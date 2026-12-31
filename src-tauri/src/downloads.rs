use crate::db::{now_iso, DbState};
use futures_util::StreamExt;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::AsyncWriteExt;
use tokio::sync::Semaphore;

pub struct DownloadManagerState {
    pub cancel_flag: Arc<AtomicBool>,
    pub semaphore: Arc<Semaphore>,
}

impl DownloadManagerState {
    pub fn new() -> Self {
        Self {
            cancel_flag: Arc::new(AtomicBool::new(false)),
            semaphore: Arc::new(Semaphore::new(4)),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadTrackInput {
    pub track_key: String,
    pub reciter_id: i64,
    pub moshaf_id: i64,
    pub surah_number: i64,
    pub url: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgressEvent {
    pub track_key: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub status: String, // "queued" | "downloading" | "completed" | "error" | "cancelled"
    pub file_path: Option<String>,
    pub error: Option<String>,
}

pub fn build_download_path(base_dir: &PathBuf, reciter_id: i64, moshaf_id: i64, surah_number: i64) -> PathBuf {
    base_dir
        .join("downloads")
        .join(reciter_id.to_string())
        .join(moshaf_id.to_string())
        .join(format!("{:03}.mp3", surah_number))
}

#[tauri::command]
pub async fn download_tracks(
    app: AppHandle,
    manager: tauri::State<'_, DownloadManagerState>,
    tracks: Vec<DownloadTrackInput>,
) -> Result<(), String> {
    manager.cancel_flag.store(false, Ordering::SeqCst);
    let base_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let client = build_download_client();

    for track in tracks {
        let _ = app.emit(
            "download-progress",
            DownloadProgressEvent {
                track_key: track.track_key.clone(),
                downloaded_bytes: 0,
                total_bytes: None,
                status: "queued".to_string(),
                file_path: None,
                error: None,
            },
        );

        let app_handle = app.clone();
        let client_clone = client.clone();
        let sem = manager.semaphore.clone();
        let cancel = manager.cancel_flag.clone();
        let base = base_dir.clone();

        tauri::async_runtime::spawn(async move {
            let _permit = match sem.acquire().await {
                Ok(p) => p,
                Err(_) => return,
            };

            if cancel.load(Ordering::SeqCst) {
                let _ = app_handle.emit(
                    "download-progress",
                    DownloadProgressEvent {
                        track_key: track.track_key,
                        downloaded_bytes: 0,
                        total_bytes: None,
                        status: "cancelled".to_string(),
                        file_path: None,
                        error: None,
                    },
                );
                return;
            }

            let target_path = build_download_path(&base, track.reciter_id, track.moshaf_id, track.surah_number);
            if let Some(parent) = target_path.parent() {
                if let Err(e) = tokio::fs::create_dir_all(parent).await {
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key,
                            downloaded_bytes: 0,
                            total_bytes: None,
                            status: "error".to_string(),
                            file_path: None,
                            error: Some(e.to_string()),
                        },
                    );
                    return;
                }
            }

            if target_path.exists() {
                let size = tokio::fs::metadata(&target_path).await.map(|m| m.len()).unwrap_or(0);
                let path_str = target_path.to_string_lossy().to_string();
                save_download_record(&app_handle, &track, &path_str, size as i64);
                let _ = app_handle.emit(
                    "download-progress",
                    DownloadProgressEvent {
                        track_key: track.track_key,
                        downloaded_bytes: size,
                        total_bytes: Some(size),
                        status: "completed".to_string(),
                        file_path: Some(path_str),
                        error: None,
                    },
                );
                return;
            }

            let track_key_for_cb = track.track_key.clone();
            let app_for_cb = app_handle.clone();
            let result = download_url_to_file(
                &client_clone,
                &track.url,
                &target_path,
                &cancel,
                move |downloaded_bytes, total_bytes| {
                    let _ = app_for_cb.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track_key_for_cb.clone(),
                            downloaded_bytes,
                            total_bytes,
                            status: "downloading".to_string(),
                            file_path: None,
                            error: None,
                        },
                    );
                },
            )
            .await;

            match result {
                Ok((downloaded, total)) => {
                    let path_str = target_path.to_string_lossy().to_string();
                    save_download_record(&app_handle, &track, &path_str, downloaded as i64);
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key,
                            downloaded_bytes: downloaded,
                            total_bytes: total.or(Some(downloaded)),
                            status: "completed".to_string(),
                            file_path: Some(path_str),
                            error: None,
                        },
                    );
                }
                Err(DownloadFileError::Cancelled(downloaded, total)) => {
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key,
                            downloaded_bytes: downloaded,
                            total_bytes: total,
                            status: "cancelled".to_string(),
                            file_path: None,
                            error: None,
                        },
                    );
                }
                Err(DownloadFileError::Failed(err, downloaded, total)) => {
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key,
                            downloaded_bytes: downloaded,
                            total_bytes: total,
                            status: "error".to_string(),
                            file_path: None,
                            error: Some(err),
                        },
                    );
                }
            }
        });
    }

    Ok(())
}

pub fn build_download_client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Furqaan/1.0.4 Chrome/120.0.0.0 Safari/537.36")
        .connect_timeout(Duration::from_secs(20))
        .timeout(Duration::from_secs(300))
        .redirect(reqwest::redirect::Policy::limited(10))
        .build()
        .unwrap_or_else(|_| reqwest::Client::new())
}

enum DownloadFileError {
    Cancelled(u64, Option<u64>),
    Failed(String, u64, Option<u64>),
}

async fn download_url_to_file<F>(
    client: &reqwest::Client,
    url: &str,
    target_path: &PathBuf,
    cancel: &AtomicBool,
    mut on_progress: F,
) -> Result<(u64, Option<u64>), DownloadFileError>
where
    F: FnMut(u64, Option<u64>),
{
    let part_path = target_path.with_extension("mp3.part");
    let mut resp_opt = None;
    let mut last_err = String::new();
    for attempt in 0..3 {
        if cancel.load(Ordering::SeqCst) {
            return Err(DownloadFileError::Cancelled(0, None));
        }
        match client.get(url).send().await {
            Ok(r) if r.status().is_success() => {
                resp_opt = Some(r);
                break;
            }
            Ok(r) => {
                last_err = format!("HTTP {}", r.status());
            }
            Err(e) => {
                last_err = e.to_string();
            }
        }
        if attempt < 2 {
            tokio::time::sleep(Duration::from_millis(300 * (attempt as u64 + 1))).await;
        }
    }

    let resp = match resp_opt {
        Some(r) => r,
        None => return Err(DownloadFileError::Failed(last_err, 0, None)),
    };

    let total = resp.content_length();
    let mut file = tokio::fs::File::create(&part_path)
        .await
        .map_err(|e| DownloadFileError::Failed(e.to_string(), 0, total))?;

    let mut stream = resp.bytes_stream();
    let mut downloaded: u64 = 0;
    let mut last_emit: u64 = 0;

    while let Some(chunk_res) = stream.next().await {
        if cancel.load(Ordering::SeqCst) {
            drop(file);
            let _ = tokio::fs::remove_file(&part_path).await;
            return Err(DownloadFileError::Cancelled(downloaded, total));
        }

        match chunk_res {
            Ok(chunk) => {
                if let Err(e) = file.write_all(&chunk).await {
                    drop(file);
                    let _ = tokio::fs::remove_file(&part_path).await;
                    return Err(DownloadFileError::Failed(e.to_string(), downloaded, total));
                }
                downloaded += chunk.len() as u64;
                if downloaded - last_emit >= 65536 {
                    last_emit = downloaded;
                    on_progress(downloaded, total);
                }
            }
            Err(e) => {
                drop(file);
                let _ = tokio::fs::remove_file(&part_path).await;
                return Err(DownloadFileError::Failed(e.to_string(), downloaded, total));
            }
        }
    }

    let _ = file.flush().await;
    drop(file);

    tokio::fs::rename(&part_path, target_path)
        .await
        .map_err(|e| DownloadFileError::Failed(e.to_string(), downloaded, total))?;

    Ok((downloaded, total))
}

fn save_download_record(app: &AppHandle, track: &DownloadTrackInput, file_path: &str, size_bytes: i64) {
    if let Some(db) = app.try_state::<DbState>() {
        if let Ok(conn) = db.conn.lock() {
            let _ = conn.execute(
                "INSERT OR REPLACE INTO downloads
                 (track_key, reciter_id, moshaf_id, surah_number, file_path, size_bytes, downloaded_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    track.track_key,
                    track.reciter_id,
                    track.moshaf_id,
                    track.surah_number,
                    file_path,
                    size_bytes,
                    now_iso()
                ],
            );
        }
    }
}

#[tauri::command]
pub fn cancel_all_downloads(manager: tauri::State<'_, DownloadManagerState>) {
    manager.cancel_flag.store(true, Ordering::SeqCst);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_build_download_path() {
        let base = PathBuf::from("C:/Users/Test/AppData");
        let path = build_download_path(&base, 102, 1, 7);
        assert!(path.to_string_lossy().ends_with("007.mp3"));
    }

    #[tokio::test]
    async fn test_download_url_to_file_retries_and_sends_user_agent() {
        use std::sync::atomic::AtomicUsize;
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        use tokio::net::TcpListener;

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let attempts = Arc::new(AtomicUsize::new(0));
        let attempts_srv = attempts.clone();

        let payload = vec![0x49u8; 80_000]; // > 65536 bytes to exercise progress callback
        let payload_srv = payload.clone();

        let server = tokio::spawn(async move {
            for i in 0..2 {
                let (mut socket, _) = listener.accept().await.unwrap();
                let mut buf = [0u8; 2048];
                let n = socket.read(&mut buf).await.unwrap();
                let req = String::from_utf8_lossy(&buf[..n]);
                assert!(
                    req.to_ascii_lowercase().contains("user-agent: mozilla/5.0"),
                    "missing browser User-Agent in request: {req}"
                );
                attempts_srv.fetch_add(1, Ordering::SeqCst);
                if i == 0 {
                    let resp = "HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
                    socket.write_all(resp.as_bytes()).await.unwrap();
                } else {
                    let header = format!(
                        "HTTP/1.1 200 OK\r\nContent-Type: audio/mpeg\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                        payload_srv.len()
                    );
                    socket.write_all(header.as_bytes()).await.unwrap();
                    socket.write_all(&payload_srv).await.unwrap();
                }
            }
        });

        let temp_dir = std::env::temp_dir().join("furqaan_dl_test");
        let _ = std::fs::create_dir_all(&temp_dir);
        let target = temp_dir.join("001.mp3");
        let _ = std::fs::remove_file(&target);

        let client = build_download_client();
        let cancel = AtomicBool::new(false);
        let mut progress_hits = 0usize;

        let res = download_url_to_file(
            &client,
            &format!("http://{addr}/001.mp3"),
            &target,
            &cancel,
            |_dl, _tot| {
                progress_hits += 1;
            },
        )
        .await;

        server.await.unwrap();

        let (downloaded, total) = match res {
            Ok(v) => v,
            Err(DownloadFileError::Failed(e, _, _)) => panic!("download failed: {e}"),
            Err(DownloadFileError::Cancelled(_, _)) => panic!("unexpected cancel"),
        };

        assert_eq!(attempts.load(Ordering::SeqCst), 2);
        assert_eq!(downloaded, payload.len() as u64);
        assert_eq!(total, Some(payload.len() as u64));
        assert!(progress_hits >= 1);
        assert!(target.exists());
        assert!(!target.with_extension("mp3.part").exists());
        assert_eq!(std::fs::read(&target).unwrap(), payload);

        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}
