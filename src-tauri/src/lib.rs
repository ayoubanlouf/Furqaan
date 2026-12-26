mod db;
mod downloads;

use db::{init_db, DbState};
use downloads::DownloadManagerState;
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_data = app.path().app_data_dir()?;
            let db_path = app_data.join("furqaan.db");
            let conn = init_db(&db_path).expect("failed to initialize SQLite database");
            app.manage(DbState {
                conn: Mutex::new(conn),
            });
            app.manage(DownloadManagerState::new());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db::db_get_state,
            db::db_create_playlist,
            db::db_delete_playlist,
            db::db_add_track_to_playlist,
            db::db_remove_track_from_playlist,
            db::db_toggle_favorite_reciter,
            db::db_toggle_favorite_track,
            db::db_record_history,
            db::db_delete_download,
            db::db_delete_moshaf_downloads,
            downloads::download_tracks,
            downloads::cancel_all_downloads,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
