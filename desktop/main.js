const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const APP_URL = process.env.CAFE_OS_URL || 'https://cafe-manager-saas.vercel.app/login';

function createWindow() {
  const win = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'Cafe OS — POS & Management Suite',
    icon: path.join(__dirname, '../public/icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#FDFBF7',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadURL(APP_URL);

  // Show clean offline screen if no internet connection
  win.webContents.on('did-fail-load', () => {
    win.loadURL(
      `data:text/html;charset=utf-8,` +
        encodeURIComponent(`
          <html>
            <body style="font-family:sans-serif;background:#FDFBF7;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
              <div style="text-align:center;max-width:380px;padding:32px;background:#fff;border-radius:20px;border:1px solid #fde68a;box-shadow:0 10px 30px rgba(0,0,0,0.06);">
                <h2 style="color:#7A242B;margin:0 0 8px;">Internet Connection Required</h2>
                <p style="color:#52525b;font-size:13px;line-height:1.5;">Cafe OS Desktop runs live on the cloud. Please check your internet connection and try again.</p>
                <button onclick="window.location.href='${APP_URL}'" style="margin-top:16px;background:#7A242B;color:#fff;border:none;padding:10px 20px;border-radius:10px;font-weight:bold;cursor:pointer;">Retry Connection</button>
              </div>
            </body>
          </html>
        `)
    );
  });

  // Open external links (WhatsApp, Razorpay, PDF) in default browser when needed
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://wa.me') || url.startsWith('https://api.whatsapp.com')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
