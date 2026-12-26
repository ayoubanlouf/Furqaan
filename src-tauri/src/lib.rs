mod db;
mod downloads;

use db::{init_db, DbState};
use downloads::DownloadManagerState;
use std::sync::Mutex;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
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

            // Build Windows System Tray
            let show_item = MenuItem::with_id(app, "show", "Show Furqaan", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let tray_menu = Menu::with_items(app, &[&show_item, &quit_item])?;

            if let Some(icon) = app.default_window_icon().cloned() {
                let _tray = TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip("Furqaan — Quran Audio")
                    .menu(&tray_menu)
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => {
                            if let Some(win) = app.get_webview_window("main") {
                                let _ = win.show();
                                let _ = win.set_focus();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            let app = tray.app_handle();
                            if let Some(win) = app.get_webview_window("main") {
                                let _ = win.show();
                                let _ = win.set_focus();
                            }
                        }
                    })
                    .build(app)?;
            }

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
