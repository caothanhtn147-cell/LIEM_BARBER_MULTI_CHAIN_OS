import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distFile = path.join(__dirname, 'dist', 'index.html');
const outputFile45 = path.join(__dirname, 'BarberPro_App_Zalo_Trial_45Days.html');
const outputFile30 = path.join(__dirname, 'BarberPro_App_Zalo_Trial_30Days.html');

if (fs.existsSync(distFile)) {
  let content = fs.readFileSync(distFile, 'utf8');

  // Inject 45-Day Trial Watermark Badge & Expiration Guard Script
  const trialInjection = `
  <div id="jct-trial-banner" style="position:fixed;bottom:12px;right:12px;z-index:99999;background:linear-gradient(135deg, rgba(20,15,5,0.95), rgba(10,8,3,0.95));border:1.5px solid #f59e0b;color:#fcd34d;padding:6px 14px;border-radius:14px;font-size:11px;font-weight:bold;font-family:sans-serif;box-shadow:0 8px 24px rgba(0,0,0,0.7);display:flex;align-items:center;gap:8px;backdrop-filter:blur(10px);">
    <span style="font-size:14px;">🔑</span>
    <div>
      <div style="color:#ffffff;font-size:11px;font-weight:900;letter-spacing:0.5px;">BẢN QUYỀN TRẢI NGHIỆM DOANH NGHIỆP</div>
      <div style="color:#f59e0b;font-size:9.5px;font-mono;">KEY: JCT-TRIAL-45DAYS-8899 | HẾT HẠN: 15/10/2026</div>
    </div>
  </div>
  <script>
    (function() {
      // 45-Day Auto Lock Verification (15/10/2026)
      var expirationDate = new Date('2026-10-15T23:59:59Z').getTime();
      var now = new Date().getTime();
      if (now > expirationDate) {
        document.body.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#07090d;color:#fff;font-family:sans-serif;text-align:center;padding:20px;"><div style="font-size:48px;margin-bottom:16px;">⏳</div><h1 style="color:#f59e0b;font-size:24px;margin-bottom:8px;">HẾT HẠN DÙNG THỬ TRẢI NGHIỆM</h1><p style="color:#94a3b8;max-width:500px;line-height:1.6;font-size:14px;">Phiên bản trải nghiệm đã kết thúc thời gian dùng thử (15/10/2026).<br>Vui lòng liên hệ <b>Sư Phụ JCT</b> để kích hoạt bản quyền vĩnh viễn và chuyển giao toàn bộ mã nguồn chuỗi.</p><div style="margin-top:20px;padding:10px 20px;border-radius:12px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);color:#fbbf24;font-size:12px;font-family:monospace;">Hotline: Sư Phụ JCT Software Studio</div></div>';
      }
    })();
  </script>
  `;

  content = content.replace('</body>', trialInjection + '</body>');
  fs.writeFileSync(outputFile45, content, 'utf8');
  fs.writeFileSync(outputFile30, content, 'utf8'); // Also sync 30 file name for safety
  console.log('✅ Generated BarberPro_App_Zalo_Trial_45Days.html successfully! Size:', fs.statSync(outputFile45).size, 'bytes');
} else {
  console.error('❌ dist/index.html does not exist. Run npm run build first.');
}
