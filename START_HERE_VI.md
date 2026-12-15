# Chạy RepoGuide từ đầu

## 1. Mở dự án

Giải nén vào **D:\repoguide**. Bên trong phải có `package.json`, `server` và `src`. Không chép đè lên GameForge.

Trong VS Code: File → Open Folder → chọn D:\repoguide. Terminal → New Terminal:

```powershell
cd D:\repoguide
Test-Path .\package.json
npm ci
npm run dev
```

Lệnh kiểm tra phải hiện True. Mở **http://localhost:5175**. Terminal sẽ có dòng `api` và `web`; giữ nó mở. Khi dừng, nhấn Ctrl + C để dừng cả hai.

## 2. Thử không cần API key

- Bấm **Khám phá repo mẫu**.
- Đọc **Lộ trình đọc mã nguồn**, mở README hoặc server/index.ts.
- Chọn một tệp trong cây bên trái để xem code, số dòng và các tệp liên quan.
- Mở **Bản đồ import** để theo dấu liên kết tĩnh giữa các tệp.
- Mở **Hỏi mã nguồn**, giữ chế độ **Tra cứu**, nhập `createTask`.
- Bấm vào nguồn S1/S2 để mở đúng đoạn code được tìm thấy.

Tra cứu chỉ là tìm các đoạn mã liên quan; chưa phải AI giải thích. Không cần đăng ký API để thử phần này.

## 3. Nhập repo của bạn

Ở GitHub, tải mã nguồn dạng ZIP qua Code → Download ZIP, hoặc tự nén thư mục mã nguồn trên máy. Không kèm node_modules, build, file bí mật hoặc dữ liệu không có quyền chia sẻ.

Bấm **Mở repo → Chọn ZIP**, đặt tên rồi bấm **Đọc & lập chỉ mục**. Giới hạn: ZIP 5 MB, tối đa 300 tệp văn bản, tổng văn bản 2 MB. Một lớp thư mục gốc chung được bỏ khỏi đường dẫn.

Nếu repo lớn, hãy tạo một ZIP chỉ chứa các thư mục cần đọc. Không cần chạy hoặc cài phụ thuộc của repo được nhập. File không hỗ trợ sẽ có trong danh sách tệp bỏ qua tại **Kết nối & quyền riêng tư**.

## 4. Bật AI khi bạn sẵn sàng

1. Sao chép `.env.example` thành `.env` trong thư mục gốc.
2. Điền OPENAI_API_KEY bằng key từ tài khoản OpenAI API của bạn và OPENAI_MODEL bằng model hỗ trợ Responses + Structured Outputs mà tài khoản có quyền dùng. README có link tài liệu chính thức; không có model mặc định.
3. Dừng và chạy lại `npm run dev`.
4. Kiểm tra trạng thái AI tại Kết nối & quyền riêng tư.
5. Chọn Hỏi AI, nhập câu hỏi. Đọc các đoạn mã trong phần xem trước rồi mới bấm Gửi cho AI.

API có cơ chế tính phí riêng. Không gửi key cho mình, không đưa vào GitHub và không đặt trong biến bắt đầu bằng VITE_. Cần kiểm chứng lời giải thích của AI bằng nguồn, kể cả khi dẫn chứng trỏ đúng dòng.

## 5. Các lỗi thường gặp

- **Không thấy package.json:** bạn mở sai thư mục. Chạy `dir` để kiểm tra.
- **Không kết nối được backend:** chờ dòng API chạy trên cổng 3001, bấm Thử kết nối lại hoặc khởi động lại npm run dev. Đừng chỉ chạy Vite.
- **Cổng đang được dùng:** dừng RepoGuide cũ. GameForge dùng 5173 nên không cần đổi cổng dự án đó.
- **Phiên repo hết hạn:** nhập lại ZIP hoặc mở mẫu. Repo ở RAM, không lưu lâu dài.
- **Không thấy AI:** cần cả key và model ở backend; khởi động lại sau khi sửa .env.
- **AI lỗi hạn mức/model:** kiểm tra tài khoản API và model; Tra cứu vẫn dùng được.
- **Muốn online:** xem README. RepoGuide cần máy chủ Node.js, không triển khai chỉ bằng GitHub Pages như GameForge.

Bạn có thể xuất báo cáo phân tích hoặc lịch sử câu hỏi thành Markdown để giữ lại điều đã tìm hiểu.
