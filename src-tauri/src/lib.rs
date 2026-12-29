mod db;
#[cfg(desktop)]
mod discord;
mod downloads;
#[cfg(desktop)]
mod window_state;

use db::{init_db, DbState};
#[cfg(desktop)]
use discord::DiscordRpcState;
use downloads::DownloadManagerState;
use std::sync::Mutex;
use tauri::Manager;

#[cfg(desktop)]
use std::sync::atomic::{AtomicBool, Ordering};
#[cfg(desktop)]
use tauri::menu::{Menu, MenuItem};
#[cfg(desktop)]
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
#[cfg(desktop)]
use tauri::WindowEvent;
#[cfg(desktop)]
use window_state::WindowStateStore;

#[cfg(desktop)]
pub struct TrayBehaviorState(pub AtomicBool);

#[cfg(desktop)]
#[tauri::command]
fn set_minimize_to_tray(state: tauri::State<'_, TrayBehaviorState>, enabled: bool) {
    state.0.store(enabled, Ordering::SeqCst);
}

#[cfg(mobile)]
#[tauri::command]
async fn check_android_update() -> Result<String, String> {
    let client = reqwest::Client::builder()
        .user_agent("Furqaan-Android")
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client
        .get("https://github.com/ayoubanlouf/Furqaan/releases/latest/download/latest.json")
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("HTTP {}", resp.status()));
    }
    resp.text().await.map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init());

    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.unminimize();
                let _ = win.set_focus();
            }
        }));

    let builder = builder.setup(|app| {
        let app_data = app.path().app_data_dir()?;
        std::fs::create_dir_all(&app_data)?;
        let db_path = app_data.join("furqaan.db");
        let conn = init_db(&db_path).expect("failed to initialize SQLite database");
        app.manage(DbState {
            conn: Mutex::new(conn),
        });
        app.manage(DownloadManagerState::new());

        #[cfg(desktop)]
        {
            app.manage(TrayBehaviorState(AtomicBool::new(true)));
            app.manage(DiscordRpcState::new());
            app.manage(WindowStateStore::new(&app_data));

            if let Some(win) = app.get_webview_window("main") {
                window_state::restore_window_state(&win, &app_data);
                let _ = win.show();
            }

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
                            if let Some(win) = app.get_webview_window("main") {
                                if let Some(store) = app.try_state::<WindowStateStore>() {
                                    store.update_from_window(&win);
                                    store.save();
                                }
                            }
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
        }

        #[cfg(mobile)]
        {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
            }
        }

        Ok(())
    });

    #[cfg(desktop)]
    let builder = builder
        .on_window_event(|window, event| {
            let app = window.app_handle();
            match event {
                WindowEvent::Resized(_) | WindowEvent::Moved(_) => {
                    if let Some(win) = app.get_webview_window(window.label()) {
                        if let Some(store) = app.try_state::<WindowStateStore>() {
                            store.update_from_window(&win);
                        }
                    }
                }
                WindowEvent::Focused(false) | WindowEvent::Destroyed => {
                    if let Some(store) = app.try_state::<WindowStateStore>() {
                        store.save();
                    }
                }
                WindowEvent::CloseRequested { api, .. } => {
                    if let Some(win) = app.get_webview_window(window.label()) {
                        if let Some(store) = app.try_state::<WindowStateStore>() {
                            store.update_from_window(&win);
                            store.save();
                        }
                    }
                    let minimize_to_tray = app
                        .try_state::<TrayBehaviorState>()
                        .map(|s| s.0.load(Ordering::SeqCst))
                        .unwrap_or(true);
                    if minimize_to_tray {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            set_minimize_to_tray,
            discord::set_discord_rpc_enabled,
            discord::update_discord_presence,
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
        ]);

    #[cfg(mobile)]
    let builder = builder.invoke_handler(tauri::generate_handler![
        check_android_update,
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
    ]);

    builder
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
