# KidJoy — App Học Tập Tiếng Anh & Toán cho Học Sinh Cấp 1

Ứng dụng web học tập dễ thương dành cho học sinh tiểu học, gồm **Tiếng Anh (5 level)** và **Toán Học (5 level)** từ cơ bản đến nâng cao, kết hợp **50 thẻ ghi nhớ (Flashcards 3D)**, **6 trò chơi tương tác**, **hệ thống huy hiệu + chuỗi ngày học (streak)**, **chế độ thách đấu đếm giờ** và **chọn linh vật đồng hành**.

## Tính năng nổi bật
- **Môn Tiếng Anh (5 Level • 25 từ vựng)**: Màu sắc → Bạn thú → Trái cây → Đồ dùng đến trường → Hành động.
  - Trò chơi: **Nghe & Chọn**, **Ghép Đôi Thẻ**, **Xếp Chữ**, **Chơi Tổng Hợp**.
- **Môn Toán Học (5 Level • 25 thẻ kiến thức)**: Tập đếm → Cộng nhẩm → Trừ nhẩm → Hình khối → Nhân chia.
  - Trò chơi: **Đếm & Tính Nhanh**, **Ghép Đôi Phép Tính**, **So Sánh `< = >`**, **Chơi Tổng Hợp**.
- **Thẻ Ghi Nhớ (Flashcards 3D)**: Lật thẻ xem nghĩa/mẹo học, nghe phát âm tiếng Anh (`en-US`), đánh dấu **Đã thuộc** / **Cần ôn lại** và lọc theo trạng thái.
- **Chế độ Thách Đấu (`⏱️`)**: Bật ngay ở màn chọn trò chơi để có thanh đếm giờ 15 giây/câu và nhận thưởng `+10 điểm` khi trả lời nhanh.
- **Huy Hiệu & Chuỗi Ngày Học (Streak)**: 8 huy hiệu thành tích tự động mở khóa + bộ đếm ngày học liên tiếp (`🔥`).
- **Chọn Linh Vật Đồng Hành**: Đổi bạn học yêu thích (`🦊`, `🐼`, `🐱`, `🐰`, `🦉`, `🦁`), lưu tự động.
- **Lưu Tiến Độ (`localStorage`)**: Lưu riêng từng môn, số sao, điểm, trạng thái 50 thẻ, huy hiệu, streak và linh vật.

## Cách chạy
Không cần cài đặt thư viện hay build:
- Mở trực tiếp file [index.html](index.html) bằng trình duyệt (Chrome, Edge, Firefox...).
- Hoặc chạy bằng Live Server / `npx serve` nếu muốn xem qua HTTP.

## Cấu trúc thư mục
```text
app kid học tập/
├── index.html          # Giao diện chính & các màn hình
├── styles.css          # Thiết kế UI/UX pastel, animation & responsive
├── src/
│   ├── data.js         # Dữ liệu 5 level Tiếng Anh & 5 level Toán Học
│   ├── storage.js      # Lưu/tải/đặt lại tiến độ bằng localStorage
│   ├── rewards.js      # Hệ thống 8 huy hiệu, streak & danh sách linh vật
│   ├── audio.js        # Âm thanh hiệu ứng (Web Audio) & phát âm (Web Speech)
│   ├── flashcards.js   # Logic lật thẻ 3D, lọc & đánh dấu thuộc
│   ├── games.js        # Logic 3 trò chơi Tiếng Anh + đếm giờ
│   ├── math-games.js   # Logic 3 trò chơi Toán Học + đếm giờ
│   └── app.js          # Điều phối màn hình, huy hiệu, linh vật & modal
├── .gitignore
└── README.md
```
