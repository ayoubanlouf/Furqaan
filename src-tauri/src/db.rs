use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState {
    pub conn: Mutex<Connection>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadedTrack {
    pub track_key: String,
    pub reciter_id: i64,
    pub moshaf_id: i64,
    pub surah_number: i64,
    pub file_path: String,
    pub size_bytes: i64,
    pub downloaded_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackRef {
    pub track_key: String,
    pub reciter_id: i64,
    pub reciter_name: String,
    pub moshaf_id: i64,
    pub moshaf_name: String,
    pub surah_number: i64,
    pub server_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Playlist {
    pub id: String,
    pub name: String,
    pub description: String,
    pub created_at: String,
    pub tracks: Vec<TrackRef>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryItem {
    pub track_key: String,
    pub reciter_id: i64,
    pub reciter_name: String,
    pub moshaf_id: i64,
    pub moshaf_name: String,
    pub surah_number: i64,
    pub server_url: String,
    pub position_secs: f64,
    pub played_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppDbState {
    pub downloads: Vec<DownloadedTrack>,
    pub playlists: Vec<Playlist>,
    pub favorite_reciter_ids: Vec<i64>,
    pub favorite_tracks: Vec<TrackRef>,
    pub history: Vec<HistoryItem>,
}

pub fn init_db(db_path: &PathBuf) -> Result<Connection> {
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent).ok();
    }
    let conn = Connection::open(db_path)?;
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS downloads (
            track_key TEXT PRIMARY KEY,
            reciter_id INTEGER NOT NULL,
            moshaf_id INTEGER NOT NULL,
            surah_number INTEGER NOT NULL,
            file_path TEXT NOT NULL,
            size_bytes INTEGER NOT NULL DEFAULT 0,
            downloaded_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS playlists (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS playlist_tracks (
            playlist_id TEXT NOT NULL,
            track_key TEXT NOT NULL,
            reciter_id INTEGER NOT NULL,
            reciter_name TEXT NOT NULL,
            moshaf_id INTEGER NOT NULL,
            moshaf_name TEXT NOT NULL,
            surah_number INTEGER NOT NULL,
            server_url TEXT NOT NULL,
            position INTEGER NOT NULL,
            PRIMARY KEY (playlist_id, track_key),
            FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS favorite_reciters (
            reciter_id INTEGER PRIMARY KEY,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS favorite_tracks (
            track_key TEXT PRIMARY KEY,
            reciter_id INTEGER NOT NULL,
            reciter_name TEXT NOT NULL,
            moshaf_id INTEGER NOT NULL,
            moshaf_name TEXT NOT NULL,
            surah_number INTEGER NOT NULL,
            server_url TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS history (
            track_key TEXT PRIMARY KEY,
            reciter_id INTEGER NOT NULL,
            reciter_name TEXT NOT NULL,
            moshaf_id INTEGER NOT NULL,
            moshaf_name TEXT NOT NULL,
            surah_number INTEGER NOT NULL,
            server_url TEXT NOT NULL,
            position_secs REAL NOT NULL DEFAULT 0,
            played_at TEXT NOT NULL
        );
        ",
    )?;
    Ok(conn)
}

fn load_full_state(conn: &Connection) -> Result<AppDbState> {
    let mut dl_stmt = conn.prepare(
        "SELECT track_key, reciter_id, moshaf_id, surah_number, file_path, size_bytes, downloaded_at FROM downloads ORDER BY downloaded_at DESC",
    )?;
    let downloads = dl_stmt
        .query_map([], |row| {
            Ok(DownloadedTrack {
                track_key: row.get(0)?,
                reciter_id: row.get(1)?,
                moshaf_id: row.get(2)?,
                surah_number: row.get(3)?,
                file_path: row.get(4)?,
                size_bytes: row.get(5)?,
                downloaded_at: row.get(6)?,
            })
        })?
        .collect::<Result<Vec<_>>>()?;

    let mut pl_stmt =
        conn.prepare("SELECT id, name, description, created_at FROM playlists ORDER BY created_at DESC")?;
    let mut playlists = pl_stmt
        .query_map([], |row| {
            Ok(Playlist {
                id: row.get(0)?,
                name: row.get(1)?,
                description: row.get(2)?,
                created_at: row.get(3)?,
                tracks: Vec::new(),
            })
        })?
        .collect::<Result<Vec<_>>>()?;

    let mut pt_stmt = conn.prepare(
        "SELECT track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url
         FROM playlist_tracks WHERE playlist_id = ?1 ORDER BY position ASC",
    )?;
    for pl in &mut playlists {
        let tracks = pt_stmt
            .query_map([&pl.id], |row| {
                Ok(TrackRef {
                    track_key: row.get(0)?,
                    reciter_id: row.get(1)?,
                    reciter_name: row.get(2)?,
                    moshaf_id: row.get(3)?,
                    moshaf_name: row.get(4)?,
                    surah_number: row.get(5)?,
                    server_url: row.get(6)?,
                })
            })?
            .collect::<Result<Vec<_>>>()?;
        pl.tracks = tracks;
    }

    let mut fr_stmt = conn.prepare("SELECT reciter_id FROM favorite_reciters ORDER BY created_at DESC")?;
    let favorite_reciter_ids = fr_stmt
        .query_map([], |row| row.get(0))?
        .collect::<Result<Vec<i64>>>()?;

    let mut ft_stmt = conn.prepare(
        "SELECT track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url
         FROM favorite_tracks ORDER BY created_at DESC",
    )?;
    let favorite_tracks = ft_stmt
        .query_map([], |row| {
            Ok(TrackRef {
                track_key: row.get(0)?,
                reciter_id: row.get(1)?,
                reciter_name: row.get(2)?,
                moshaf_id: row.get(3)?,
                moshaf_name: row.get(4)?,
                surah_number: row.get(5)?,
                server_url: row.get(6)?,
            })
        })?
        .collect::<Result<Vec<_>>>()?;

    let mut h_stmt = conn.prepare(
        "SELECT track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url, position_secs, played_at
         FROM history ORDER BY played_at DESC LIMIT 30",
    )?;
    let history = h_stmt
        .query_map([], |row| {
            Ok(HistoryItem {
                track_key: row.get(0)?,
                reciter_id: row.get(1)?,
                reciter_name: row.get(2)?,
                moshaf_id: row.get(3)?,
                moshaf_name: row.get(4)?,
                surah_number: row.get(5)?,
                server_url: row.get(6)?,
                position_secs: row.get(7)?,
                played_at: row.get(8)?,
            })
        })?
        .collect::<Result<Vec<_>>>()?;

    Ok(AppDbState {
        downloads,
        playlists,
        favorite_reciter_ids,
        favorite_tracks,
        history,
    })
}

pub fn now_iso() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("{}", secs)
}

#[tauri::command]
pub fn db_get_state(state: tauri::State<'_, DbState>) -> Result<AppDbState, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    load_full_state(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn db_create_playlist(
    state: tauri::State<'_, DbState>,
    id: String,
    name: String,
    description: String,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO playlists (id, name, description, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![id, name, description, now_iso()],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn db_delete_playlist(state: tauri::State<'_, DbState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM playlists WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn db_add_track_to_playlist(
    state: tauri::State<'_, DbState>,
    playlist_id: String,
    track: TrackRef,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let next_pos: i64 = conn
        .query_row(
            "SELECT COALESCE(MAX(position), -1) + 1 FROM playlist_tracks WHERE playlist_id = ?1",
            params![playlist_id],
            |row| row.get(0),
        )
        .unwrap_or(0);
    conn.execute(
        "INSERT OR IGNORE INTO playlist_tracks
         (playlist_id, track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url, position)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            playlist_id,
            track.track_key,
            track.reciter_id,
            track.reciter_name,
            track.moshaf_id,
            track.moshaf_name,
            track.surah_number,
            track.server_url,
            next_pos
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn db_remove_track_from_playlist(
    state: tauri::State<'_, DbState>,
    playlist_id: String,
    track_key: String,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "DELETE FROM playlist_tracks WHERE playlist_id = ?1 AND track_key = ?2",
        params![playlist_id, track_key],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn db_toggle_favorite_reciter(
    state: tauri::State<'_, DbState>,
    reciter_id: i64,
) -> Result<bool, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let exists: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM favorite_reciters WHERE reciter_id = ?1)",
            params![reciter_id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    if exists {
        conn.execute(
            "DELETE FROM favorite_reciters WHERE reciter_id = ?1",
            params![reciter_id],
        )
        .map_err(|e| e.to_string())?;
        Ok(false)
    } else {
        conn.execute(
            "INSERT INTO favorite_reciters (reciter_id, created_at) VALUES (?1, ?2)",
            params![reciter_id, now_iso()],
        )
        .map_err(|e| e.to_string())?;
        Ok(true)
    }
}

#[tauri::command]
pub fn db_toggle_favorite_track(
    state: tauri::State<'_, DbState>,
    track: TrackRef,
) -> Result<bool, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let exists: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM favorite_tracks WHERE track_key = ?1)",
            params![track.track_key],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    if exists {
        conn.execute(
            "DELETE FROM favorite_tracks WHERE track_key = ?1",
            params![track.track_key],
        )
        .map_err(|e| e.to_string())?;
        Ok(false)
    } else {
        conn.execute(
            "INSERT INTO favorite_tracks
             (track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                track.track_key,
                track.reciter_id,
                track.reciter_name,
                track.moshaf_id,
                track.moshaf_name,
                track.surah_number,
                track.server_url,
                now_iso()
            ],
        )
        .map_err(|e| e.to_string())?;
        Ok(true)
    }
}

#[tauri::command]
pub fn db_record_history(
    state: tauri::State<'_, DbState>,
    track: TrackRef,
    position_secs: f64,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO history
         (track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url, position_secs, played_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
         ON CONFLICT(track_key) DO UPDATE SET
           position_secs = excluded.position_secs,
           played_at = excluded.played_at",
        params![
            track.track_key,
            track.reciter_id,
            track.reciter_name,
            track.moshaf_id,
            track.moshaf_name,
            track.surah_number,
            track.server_url,
            position_secs,
            now_iso()
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn db_delete_download(
    state: tauri::State<'_, DbState>,
    track_key: String,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let path: Option<String> = conn
        .query_row(
            "SELECT file_path FROM downloads WHERE track_key = ?1",
            params![track_key],
            |row| row.get(0),
        )
        .ok();
    if let Some(p) = path {
        std::fs::remove_file(p).ok();
    }
    conn.execute("DELETE FROM downloads WHERE track_key = ?1", params![track_key])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn db_delete_moshaf_downloads(
    state: tauri::State<'_, DbState>,
    reciter_id: i64,
    moshaf_id: i64,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT file_path FROM downloads WHERE reciter_id = ?1 AND moshaf_id = ?2")
        .map_err(|e| e.to_string())?;
    let paths: Vec<String> = stmt
        .query_map(params![reciter_id, moshaf_id], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    for p in paths {
        std::fs::remove_file(p).ok();
    }
    conn.execute(
        "DELETE FROM downloads WHERE reciter_id = ?1 AND moshaf_id = ?2",
        params![reciter_id, moshaf_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_db_init_and_playlist_flow() {
        let dir = std::env::temp_dir().join(format!("furqaan_test_{}", now_iso()));
        let db_path = dir.join("test.db");
        let conn = init_db(&db_path).expect("init db");

        conn.execute(
            "INSERT INTO playlists (id, name, description, created_at) VALUES (?1, ?2, ?3, ?4)",
            params!["pl-1", "Night", "Peaceful", "100"],
        )
        .unwrap();

        conn.execute(
            "INSERT INTO playlist_tracks (playlist_id, track_key, reciter_id, reciter_name, moshaf_id, moshaf_name, surah_number, server_url, position)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params!["pl-1", "102:1:67", 102, "Maher", 1, "Hafs", 67, "https://server11.mp3quran.net/maher/", 0],
        )
        .unwrap();

        let state = load_full_state(&conn).unwrap();
        assert_eq!(state.playlists.len(), 1);
        assert_eq!(state.playlists[0].tracks.len(), 1);
        assert_eq!(state.playlists[0].tracks[0].surah_number, 67);

        drop(conn);
        std::fs::remove_dir_all(dir).ok();
    }
}
