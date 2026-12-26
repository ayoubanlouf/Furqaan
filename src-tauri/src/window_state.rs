use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{PhysicalPosition, PhysicalSize, Position, Size, WebviewWindow};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WindowState {
    pub width: u32,
    pub height: u32,
    pub x: i32,
    pub y: i32,
    pub maximized: bool,
}

impl Default for WindowState {
    fn default() -> Self {
        Self {
            width: 1140,
            height: 680,
            x: 0,
            y: 0,
            maximized: false,
        }
    }
}

pub struct WindowStateStore {
    path: PathBuf,
    state: Mutex<WindowState>,
}

impl WindowStateStore {
    pub fn new(app_data: &Path) -> Self {
        let path = app_data.join("window-state.json");
        let state = load_from_disk(&path).unwrap_or_default();
        Self {
            path,
            state: Mutex::new(state),
        }
    }

    pub fn update_from_window(&self, win: &WebviewWindow) {
        if win.is_minimized().unwrap_or(false) {
            return;
        }
        let is_maximized = win.is_maximized().unwrap_or(false);
        if let Ok(mut guard) = self.state.lock() {
            guard.maximized = is_maximized;
            if !is_maximized {
                if let Ok(size) = win.inner_size() {
                    if size.width >= 600 && size.height >= 400 {
                        guard.width = size.width;
                        guard.height = size.height;
                    }
                }
                if let Ok(pos) = win.outer_position() {
                    // Windows uses -32000 for off-screen minimized windows; guard against it
                    if pos.x > -30000 && pos.y > -30000 {
                        guard.x = pos.x;
                        guard.y = pos.y;
                    }
                }
            }
        }
    }

    pub fn save(&self) {
        if let Ok(guard) = self.state.lock() {
            if let Some(parent) = self.path.parent() {
                let _ = fs::create_dir_all(parent);
            }
            if let Ok(json) = serde_json::to_string_pretty(&*guard) {
                let _ = fs::write(&self.path, json);
            }
        }
    }
}

pub fn load_from_disk(path: &Path) -> Option<WindowState> {
    let raw = fs::read_to_string(path).ok()?;
    let parsed: WindowState = serde_json::from_str(&raw).ok()?;
    if parsed.width < 600 || parsed.height < 400 {
        return None;
    }
    Some(parsed)
}

pub fn rect_intersects_monitor(
    x: i32,
    y: i32,
    width: u32,
    height: u32,
    mx: i32,
    my: i32,
    mw: u32,
    mh: u32,
) -> bool {
    let rx2 = x.saturating_add(width as i32);
    let ry2 = y.saturating_add(height as i32);
    let mx2 = mx.saturating_add(mw as i32);
    let my2 = my.saturating_add(mh as i32);

    let overlap_x = rx2.min(mx2) - x.max(mx);
    let overlap_y = ry2.min(my2) - y.max(my);
    overlap_x >= 100 && overlap_y >= 100
}

pub fn restore_window_state(win: &WebviewWindow, app_data: &Path) {
    let path = app_data.join("window-state.json");
    let Some(saved) = load_from_disk(&path) else {
        // First launch: keep default size from tauri.conf.json, centered & unmaximized
        let _ = win.center();
        return;
    };

    let _ = win.set_size(Size::Physical(PhysicalSize {
        width: saved.width,
        height: saved.height,
    }));

    let pos_visible = win
        .available_monitors()
        .map(|monitors| {
            monitors.iter().any(|m| {
                let mp = m.position();
                let ms = m.size();
                rect_intersects_monitor(
                    saved.x,
                    saved.y,
                    saved.width,
                    saved.height,
                    mp.x,
                    mp.y,
                    ms.width,
                    ms.height,
                )
            })
        })
        .unwrap_or(false);

    if pos_visible {
        let _ = win.set_position(Position::Physical(PhysicalPosition {
            x: saved.x,
            y: saved.y,
        }));
    } else {
        let _ = win.center();
    }

    if saved.maximized {
        let _ = win.maximize();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_window_state_is_unmaximized_and_compact() {
        let def = WindowState::default();
        assert!(!def.maximized);
        assert_eq!(def.width, 1140);
        assert_eq!(def.height, 680);
    }

    #[test]
    fn rect_intersection_checks_visible_overlap() {
        // Inside 1920x1080 primary monitor
        assert!(rect_intersects_monitor(100, 100, 1140, 680, 0, 0, 1920, 1080));
        // Disconnected second monitor far to the right
        assert!(!rect_intersects_monitor(2500, 100, 1140, 680, 0, 0, 1920, 1080));
        // Minimized off-screen sentinel
        assert!(!rect_intersects_monitor(-32000, -32000, 1140, 680, 0, 0, 1920, 1080));
    }

    #[test]
    fn load_rejects_corrupt_or_tiny_sizes() {
        let dir = std::env::temp_dir().join("furqaan_win_state_test");
        let _ = fs::create_dir_all(&dir);
        let path = dir.join("tiny.json");
        fs::write(
            &path,
            r#"{"width":100,"height":100,"x":0,"y":0,"maximized":false}"#,
        )
        .unwrap();
        assert!(load_from_disk(&path).is_none());

        let valid_path = dir.join("valid.json");
        fs::write(
            &valid_path,
            r#"{"width":1200,"height":720,"x":50,"y":40,"maximized":true}"#,
        )
        .unwrap();
        let loaded = load_from_disk(&valid_path).unwrap();
        assert_eq!(loaded.width, 1200);
        assert_eq!(loaded.height, 720);
        assert!(loaded.maximized);

        let _ = fs::remove_dir_all(&dir);
    }
}
