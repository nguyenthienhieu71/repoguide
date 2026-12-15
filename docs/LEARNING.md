# Học và phát triển RepoGuide

## Thứ tự học

1. Chạy repo mẫu. Theo đường đi: frontend src/api.ts → backend server/app.ts → server/core.ts → kết quả quay về Chat.
2. Đọc shared/types.ts: phân biệt Repo, FileInfo, SourceRef và Answer.
3. Viết một hàm tìm từ khóa trong chuỗi, sau đó đọc retrieve để hiểu cách xếp hạng các đoạn code.
4. Xem vì sao parse/validate dữ liệu tại backend là cần thiết dù frontend dùng TypeScript.
5. Đọc archive.ts để hiểu đọc từng entry, giới hạn dung lượng và đường dẫn traversal. Không cần chạy repo được tải lên.
6. Đọc ai.ts: prompt, structured output, source IDs, timeout và token budget là các phần khác nhau.
7. Chạy unit/API test, rồi E2E. Tự đổi một trường hợp kiểm thử và dự đoán kết quả.

## Tính năng bạn tự làm để đưa vào portfolio

Thêm bộ lọc ngôn ngữ cho tìm kiếm:

- Frontend gửi ngôn ngữ cùng câu hỏi.
- Backend kiểm tra giá trị và chỉ tìm trong tệp có ngôn ngữ đó.
- Viết test với hai tệp cùng từ khóa nhưng khác ngôn ngữ.
- Ghi rõ ảnh hưởng khi không còn dẫn chứng; không gửi AI khi không có ngữ cảnh.

Hoặc cải thiện bộ giải import alias `@/` cho một cấu hình tsconfig cụ thể. Nêu rõ trường hợp được hỗ trợ và chưa hỗ trợ.

## Câu hỏi phỏng vấn

- RepoGuide đang dùng retrieval kiểu gì? Vì sao không gọi nó là vector search?
- Vì sao client không giữ OpenAI API key?
- Dẫn nguồn đúng có chứng minh câu trả lời đúng không?
- File ZIP có những rủi ro tài nguyên và đường dẫn nào?
- Khi server restart, nguồn và lịch sử còn không?
- Tại sao cần xác nhận sau khi xem trước đoạn mã?
- Nếu làm nhiều người dùng, cần thêm gì ngoài mã truy cập chung?
- Bạn sẽ đánh giá câu trả lời AI bằng dữ liệu nào thay vì chỉ xem vài câu demo?

Hãy mô tả trung thực phần AI hỗ trợ tạo khung và phần bạn đã tự đọc, sửa, kiểm thử và đánh giá. Một tính năng nhỏ bạn hiểu sâu có giá trị hơn lời khẳng định chung rằng bạn tự xây toàn bộ hệ thống.
