use discord_rich_presence::{activity, DiscordIpc, DiscordIpcClient};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

const DISCORD_APP_ID: &str = "1586519537040359456";

pub struct DiscordRpcState {
    pub client: Mutex<Option<DiscordIpcClient>>,
    pub enabled: AtomicBool,
}

impl DiscordRpcState {
    pub fn new() -> Self {
        Self {
            client: Mutex::new(None),
            enabled: AtomicBool::new(true),
        }
    }
}

fn ensure_connected(guard: &mut Option<DiscordIpcClient>) -> Option<&mut DiscordIpcClient> {
    if guard.is_none() {
        let mut client = DiscordIpcClient::new(DISCORD_APP_ID);
        if client.connect().is_ok() {
            *guard = Some(client);
        }
    }
    guard.as_mut()
}

#[tauri::command]
pub fn set_discord_rpc_enabled(state: tauri::State<'_, DiscordRpcState>, enabled: bool) {
    state.enabled.store(enabled, Ordering::SeqCst);
    if !enabled {
        if let Ok(mut guard) = state.client.lock() {
            if let Some(client) = guard.as_mut() {
                let _ = client.clear_activity();
            }
        }
    }
}

#[tauri::command]
pub fn update_discord_presence(
    state: tauri::State<'_, DiscordRpcState>,
    surah_title: String,
    reciter_line: String,
    large_image: String,
    elapsed_secs: f64,
    duration_secs: f64,
    is_playing: bool,
) {
    if !state.enabled.load(Ordering::SeqCst) {
        return;
    }

    let Ok(mut guard) = state.client.lock() else {
        return;
    };

    let Some(client) = ensure_connected(&mut guard) else {
        return;
    };

    if !is_playing {
        let _ = client.clear_activity();
        return;
    }

    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let start_ts = now - (elapsed_secs.max(0.0) as i64);
    let end_ts = if duration_secs > elapsed_secs {
        Some(start_ts + (duration_secs as i64))
    } else {
        None
    };

    let mut timestamps = activity::Timestamps::new().start(start_ts);
    if let Some(end) = end_ts {
        timestamps = timestamps.end(end);
    }

    let assets = activity::Assets::new()
        .large_image(&large_image)
        .large_text(&surah_title)
        .small_image("furqaan_logo")
        .small_text("Furqaan");

    let payload = activity::Activity::new()
        .activity_type(activity::ActivityType::Listening)
        .details(&surah_title)
        .state(&reciter_line)
        .assets(assets)
        .timestamps(timestamps);

    if client.set_activity(payload).is_err() {
        // Reconnect once if Discord restarted
        *guard = None;
        if let Some(reconnected) = ensure_connected(&mut guard) {
            let assets2 = activity::Assets::new()
                .large_image(&large_image)
                .large_text(&surah_title)
                .small_image("furqaan_logo")
                .small_text("Furqaan");
            let mut ts2 = activity::Timestamps::new().start(start_ts);
            if let Some(end) = end_ts {
                ts2 = ts2.end(end);
            }
            let payload2 = activity::Activity::new()
                .activity_type(activity::ActivityType::Listening)
                .details(&surah_title)
                .state(&reciter_line)
                .assets(assets2)
                .timestamps(ts2);
            let _ = reconnected.set_activity(payload2);
        }
    }
}
