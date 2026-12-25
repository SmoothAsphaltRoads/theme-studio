chrome.runtime.onMessage.addListener(m => { if (m?.play) JST.play(m.play.sound, m.play.theme, m.play.volume); });
