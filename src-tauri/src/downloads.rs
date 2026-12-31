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
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Furqaan/1.0.4 Chrome/120.0.0.0 Safari/537.36")
        .connect_timeout(Duration::from_secs(20))
        .timeout(Duration::from_secs(300))
        .redirect(reqwest::redirect::Policy::limited(10))
        .build()
        .unwrap_or_else(|_| reqwest::Client::new());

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

            let part_path = target_path.with_extension("mp3.part");
            let mut resp_opt = None;
            let mut last_err = String::new();
            for attempt in 0..3 {
                if cancel.load(Ordering::SeqCst) {
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key.clone(),
                            downloaded_bytes: 0,
                            total_bytes: None,
                            status: "cancelled".to_string(),
                            file_path: None,
                            error: None,
                        },
                    );
                    return;
                }
                match client_clone.get(&track.url).send().await {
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
                    tokio::time::sleep(Duration::from_millis(600 * (attempt as u64 + 1))).await;
                }
            }

            let resp = match resp_opt {
                Some(r) => r,
                None => {
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key,
                            downloaded_bytes: 0,
                            total_bytes: None,
                            status: "error".to_string(),
                            file_path: None,
                            error: Some(last_err),
                        },
                    );
                    return;
                }
            };

            let total = resp.content_length();
            let mut file = match tokio::fs::File::create(&part_path).await {
                Ok(f) => f,
                Err(e) => {
                    let _ = app_handle.emit(
                        "download-progress",
                        DownloadProgressEvent {
                            track_key: track.track_key,
                            downloaded_bytes: 0,
                            total_bytes: total,
                            status: "error".to_string(),
                            file_path: None,
                            error: Some(e.to_string()),
                        },
                    );
                    return;
                }
            };

            let mut stream = resp.bytes_stream();
            let mut downloaded: u64 = 0;
            let mut last_emit: u64 = 0;

            while let Some(chunk_res) = stream.next().await {
                if cancel.load(Ordering::SeqCst) {
                    drop(file);
                    let _ = tokio::fs::remove_file(&part_path).await;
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
                    return;
                }

                match chunk_res {
                    Ok(chunk) => {
                        if let Err(e) = file.write_all(&chunk).await {
                            drop(file);
                            let _ = tokio::fs::remove_file(&part_path).await;
                            let _ = app_handle.emit(
                                "download-progress",
                                DownloadProgressEvent {
                                    track_key: track.track_key,
                                    downloaded_bytes: downloaded,
                                    total_bytes: total,
                                    status: "error".to_string(),
                                    file_path: None,
                                    error: Some(e.to_string()),
                                },
                            );
                            return;
                        }
                        downloaded += chunk.len() as u64;
                        if downloaded - last_emit >= 65536 {
                            last_emit = downloaded;
                            let _ = app_handle.emit(
                                "download-progress",
                                DownloadProgressEvent {
                                    track_key: track.track_key.clone(),
                                    downloaded_bytes: downloaded,
                                    total_bytes: total,
                                    status: "downloading".to_string(),
                                    file_path: None,
                                    error: None,
                                },
                            );
                        }
                    }
                    Err(e) => {
                        drop(file);
                        let _ = tokio::fs::remove_file(&part_path).await;
                        let _ = app_handle.emit(
                            "download-progress",
                            DownloadProgressEvent {
                                track_key: track.track_key,
                                downloaded_bytes: downloaded,
                                total_bytes: total,
                                status: "error".to_string(),
                                file_path: None,
                                error: Some(e.to_string()),
                            },
                        );
                        return;
                    }
                }
            }

            let _ = file.flush().await;
            drop(file);

            if let Err(e) = tokio::fs::rename(&part_path, &target_path).await {
                let _ = app_handle.emit(
                    "download-progress",
                    DownloadProgressEvent {
                        track_key: track.track_key,
                        downloaded_bytes: downloaded,
                        total_bytes: total,
                        status: "error".to_string(),
                        file_path: None,
                        error: Some(e.to_string()),
                    },
                );
                return;
            }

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
        });
    }

    Ok(())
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
}
