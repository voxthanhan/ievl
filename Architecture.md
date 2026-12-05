# BẢN THIẾT KẾ HỆ THỐNG: NỀN TẢNG GIÁO TRÌNH SỐ & PHÒNG THÍ NGHIỆM ẢO ĐIỆN CÔNG NGHIỆP

**Mục tiêu:** Xây dựng nền tảng web phục vụ giảng dạy, trình chiếu trên lớp, mô phỏng nguyên lý mạch điện công nghiệp, thí nghiệm đo lường ảo (VOM, Ampe kìm, Megohmmeter) và thực hành dò pan bệnh qua QR Code cho học sinh/sinh viên, triển khai tối ưu trên **Vercel**.

---

## 1. Kiến trúc tổng thể & Nguyên lý thiết kế

Hệ thống được xây dựng theo mô hình **Client-First Simulation** kết hợp **Serverless Backend** và **Data-Driven Design** (lập trình hướng dữ liệu):

* **Client-First Simulation:** Toàn bộ thuật toán giải mạch điện, máy trạng thái khí cụ, đo lường VOM và đồ họa tương tác chạy trực tiếp trên trình duyệt của người dùng (độ trễ bằng $0$, không tiêu tốn tài nguyên hàm Serverless của Vercel, hoạt động ổn định ngay cả khi hàng chục học sinh cùng thao tác).
* **Decoupled 3-Tier Architecture:** Tách biệt hoàn toàn **Lõi vật lý điện (Pure TypeScript)** khỏi **Tầng trạng thái (Zustand)** và **Tầng giao diện (React/SVG)** để dễ dàng kiểm thử, bảo trì và nâng cấp.
* **Data-Driven Circuits:** Mỗi sơ đồ mạch và kịch bản pan bệnh được khai báo bằng cấu trúc dữ liệu chuẩn hóa (JSON/TypeScript Schema). Thêm mạch điện mới không cần sửa mã nguồn của bộ giải mạch.

```text
[GIẢNG VIÊN - Máy chiếu / Laptop]                  [HỌC SINH - Điện thoại / PC Xưởng]
  ├── Chuyển đổi giáo trình Word (.docx -> .mdx)      ├── Quét mã QR bài thực hành
  ├── Trình chiếu bài giảng tương tác                 ├── Chọn Lớp -> Chọn Tên (Không cần đăng nhập)
  └── Chọn mạch / Gài Pan bệnh -> Xuất mã QR          └── Vận hành mạch, đo VOM, dò lỗi -> Nộp bài
                 │                                                   │
                 └─────────────────────────┬─────────────────────────┘
                                           ▼
                        [VERCEL EDGE & NEXT.JS APP ROUTER]
                          ├── Static/MDX Pages (Giáo trình số & Công thức KaTeX)
                          ├── Client Simulation Engine (Pure TS + Interactive SVG)
                          └── Server Actions / Route Handlers (API)
                                           │
                                           ▼
                           [NEON / SUPABASE (PostgreSQL)]
                             (Lớp học, Danh sách SV, Phiên QR, Kịch bản Pan, Điểm)
```

---

## 2. Bộ công nghệ (Tech Stack) tối ưu

| Phân hệ | Công nghệ lựa chọn | Vai trò & Lý do tối ưu cho bảo trì, mở rộng |
| :--- | :--- | :--- |
| **Framework & Ngôn ngữ** | **Next.js (App Router) + TypeScript (Strict)** | Tương thích gốc với Vercel; kiểm soát chặt chẽ kiểu dữ liệu của từng chân đấu nối và trạng thái khí cụ ngay lúc biên dịch. |
| **Quản lý giáo trình** | **MDX + Velite + KaTeX** | Viết giáo trình bằng Markdown nhúng component mạch chạy thử; tự động kiểm tra lỗi cú pháp lúc build; hiển thị sắc nét công thức điện ($I_{đm}, \cos\varphi, \Delta U\%$). |
| **Chuyển đổi tài liệu** | **Pandoc + Node.js Script** | Tự động chuyển đổi file giáo trình Word (`.docx`) sẵn có sang `.mdx`, giữ nguyên công thức toán và tách toàn bộ hình ảnh. |
| **Đồ họa mô phỏng 2D** | **Interactive SVG + `react-zoom-pan-pinch`** | Chuẩn nét vẽ kỹ thuật IEC 60617 ở mọi mức phóng to; mỗi đầu cực (`A1`, `13`, `L1`) là phần tử DOM độc lập giúp bắt sự kiện chạm que đo VOM chính xác trên cả màn hình cảm ứng điện thoại. |
| **Đồ họa 3D (Mở rộng)** | **React Three Fiber (Three.js)** | Dựng mô hình trực quan tủ điện công nghiệp hoặc cấu tạo bổ đôi động cơ không đồng bộ 3 pha. |
| **Quản lý trạng thái** | **Zustand** | Cập nhật trạng thái đóng/cắt khí cụ với tần suất cao mà không gây re-render toàn trang. |
| **Kiểm định dữ liệu** | **Zod** | Chuẩn hóa cấu trúc file định nghĩa mạch điện, cấu hình pan bệnh và dữ liệu nộp bài API. |
| **Cơ sở dữ liệu & ORM** | **Neon (PostgreSQL) + Drizzle ORM** | Kết nối qua HTTP serverless driver giúp chịu tải tốt khi cả lớp quét QR và nộp bài cùng lúc; quản lý lược đồ bảng gọn nhẹ. |
| **Giao diện (UI)** | **Tailwind CSS + shadcn/ui** | Tùy biến linh hoạt giao diện bảng điều khiển thí nghiệm, đồng hồ VOM và chế độ trình chiếu. |
| **Kiểm thử tự động** | **Vitest** | Kiểm thử độc lập logic điện (ví dụ: test chống ngắn mạch khóa chéo $K_1 - K_2$) mà không cần mở trình duyệt. |

---

## 3. Cấu trúc thư mục mã nguồn (Modular Architecture)

Cấu trúc thư mục phân tách rành mạch giữa **Nội dung giáo trình**, **Lõi kỹ thuật điện**, **Dữ liệu sơ đồ** và **Giao diện ứng dụng**:

```text
elec-lab-platform/
├── content/                       # [NỘI DUNG GIÁO TRÌNH] File .mdx sinh ra từ Word
│   └── trang-bi-dien/
│       ├── 01-khi-cu-dien-ha-ap.mdx
│       ├── 02-khoi-dong-tu-don.mdx
│       └── 03-khoi-dong-sao-tam-giac.mdx
├── public/
│   └── images/lessons/            # Hình ảnh tự động trích xuất từ file Word
├── scripts/
│   └── import-docx.ts             # Công cụ tự động chuyển đổi .docx -> .mdx
├── src/
│   ├── core/                      # [TẦNG 1: LÕI MÔ PHỎNG] 100% Pure TypeScript
│   │   ├── solver/
│   │   │   ├── circuit-graph.ts   # Thuật toán BFS tìm đường dẫn điện & phát hiện ngắn mạch
│   │   │   ├── simulation-loop.ts # Vòng lặp cập nhật Timer, Contactor, Động cơ theo thời gian thực
│   │   │   └── fault-injector.ts  # Bộ tiêm lỗi (hở mạch, ngắn mạch, kẹt tiếp điểm)
│   │   ├── devices/               # Mô hình vật lý khí cụ (MCB, Contactor, Timer, ThermalRelay, Motor3P)
│   │   └── instruments/           # Thuật toán đo VOM (V_AC, V_DC, Ohm, Buzzer), Ampe kìm, Megohmmeter
│   ├── circuits/                  # [DỮ LIỆU MẠCH ĐIỆN] Thiết kế hướng dữ liệu
│   │   ├── schema.ts              # Bộ kiểm tra chuẩn dữ liệu mạch & pan bệnh bằng Zod
│   │   ├── symbols/               # Thư viện ký hiệu đồ họa SVG chuẩn IEC 60617
│   │   └── definitions/           # Khai báo tọa độ, dây nối từng mạch điện độc lập
│   │       ├── dol-starter.ts
│   │       ├── reverse-motor.ts
│   │       └── star-delta.ts
│   ├── store/                     # [TẦNG 2: QUẢN LÝ TRẠNG THÁI]
│   │   └── use-lab-store.ts       # Zustand store kết nối Lõi mô phỏng với Giao diện
│   ├── components/                # [TẦNG 3: GIAO DIỆN HIỂN THỊ]
│   │   ├── lab/                   # Bảng mạch SVG tương tác, hiệu ứng đổi màu dây, kéo thả que đo
│   │   ├── instruments-ui/        # Giao diện đồng hồ VOM kim/số, Ampe kìm
│   │   ├── presenter/             # Công cụ trình chiếu lớp học, bút vẽ chú thích (Annotation)
│   │   ├── mdx/                   # Các component tương tác nhúng trong bài giảng (<VirtualLab />)
│   │   └── ui/                    # Các component cơ bản từ shadcn/ui
│   ├── db/                        # [CƠ SỞ DỮ LIỆU]
│   │   ├── index.ts               # Kết nối Neon PostgreSQL serverless
│   │   └── schema.ts              # Định nghĩa các bảng bằng Drizzle ORM
│   └── app/                       # [ĐỊNH TUYẾN NEXT.JS APP ROUTER]
│       ├── (presenter)/           # Giao diện trình chiếu cho giảng viên
│       │   └── giao-trinh/[slug]/
│       ├── (workshop)/            # Giao diện thực hành trên điện thoại/PC cho học sinh
│       │   ├── join/[sessionCode]/
│       │   └── lab/[sessionCode]/
│       ├── admin/                 # Quản lý lớp học, tạo kịch bản pan, sinh QR Code, xem thống kê
│       └── api/                   # Route Handlers xử lý lưu kết quả thực hành
├── tests/                         # Unit tests kiểm tra logic mạch điện bằng Vitest
└── velite.config.ts               # Cấu hình biên dịch bài giảng MDX & KaTeX
```

---

## 4. Thiết kế chi tiết các phân hệ chuyên môn

### 4.1. Lõi giải mạch điện & Dụng cụ đo ảo (`src/core/`)

1. **Đồ thị kết nối điện (Connectivity Graph - `circuit-graph.ts`):**
   * Biểu diễn toàn bộ tủ điện thành tập hợp các **Nút đấu dây (Nodes/Pins)** và **Cạnh dẫn điện (Edges)** (dây nối, tiếp điểm, cuộn dây).
   * Mỗi khi có tác động cơ khí (bấm nút `ON/OFF`, gạt `MCB`) hoặc thay đổi trạng thái khí cụ, thuật toán **BFS (Breadth-First Search)** quét từ các nguồn pha ($L_1, L_2, L_3$) và trung tính ($N$):
     * **Xác định điện thế nút:** Đánh dấu các dây dẫn đang mang điện để đổi màu trực quan (Pha $L_1$: Đỏ, Pha $L_2$: Vàng, Pha $L_3$: Xanh lá, Trung tính $N$: Xanh dương, Mất điện: Xám).
     * **Bảo vệ ngắn mạch:** Nếu phát hiện đường dẫn trực tiếp không qua tải giữa 2 pha khác nhau hoặc giữa pha và trung tính, hệ thống tự động tác động nhảy `MCB/MCCB` và hiển thị cảnh báo ngắn mạch.
2. **Máy trạng thái khí cụ (`src/core/devices/`):**
   * **Contactor ($K$):** Kiểm tra hiệu điện thế giữa 2 đầu cuộn hút $A_1 - A_2$. Khi đạt điện áp định mức $\rightarrow$ chuyển trạng thái `ENERGIZED`, đóng các tiếp điểm NO (`13-14`, `1-2`, `3-4`, `5-6`) và mở tiếp điểm NC (`21-22`).
   * **Rơ-le thời gian ($KT$):** Kích hoạt bộ đếm thời gian (`delayMs`) khi cuộn dây có điện; hết thời gian trễ mới đảo trạng thái tiếp điểm định thời (`55-56`, `67-68`).
   * **Rơ-le nhiệt ($RN$):** Mở tiếp điểm thường đóng (`95-96`) khi xảy ra quá tải hoặc khi kích hoạt kịch bản pan bệnh.
   * **Động cơ KĐB 3 pha ($M$):** Kiểm tra thứ tự pha cấp vào đầu cực ($U, V, W$) và kiểu đấu nối (Sao $Y$ hay Tam giác $\Delta$) để tính toán chiều quay thuận/nghịch và dòng điện tiêu thụ.
3. **Đồng hồ đo ảo (`src/core/instruments/`):**
   * **VOM (Kim & Số):** Tính toán điện áp hiệu dụng hoặc tổng trở tương đương giữa 2 điểm đặt que đo Đỏ và Đen. Hỗ trợ thang đo $V_{AC}$, $V_{DC}$, $\Omega \times 1$, $\Omega \times 10$, thang thông mạch (phát âm thanh bíp khi $R < 30\Omega$). Cảnh báo thao tác sai nếu học sinh để thang đo $\Omega$ mà đo trực tiếp vào nguồn có điện áp.
   * **Ampe kìm:** Đọc giá trị dòng điện chạy qua nhánh dây động lực được kẹp (hiển thị dòng khởi động $I_{kđ} \approx (5 \div 7) I_{đm}$ trong quá trình đề-pa và ổn định về $I_{đm}$).

### 4.2. Định nghĩa mạch điện & Kịch bản Pan bệnh hướng dữ liệu (`src/circuits/`)

Mỗi bài thực hành được khai báo độc lập dưới dạng đối tượng TypeScript/JSON:

```typescript
export interface FaultScenario {
  id: string;
  title: string;
  symptom: string; // Mô tả hiện tượng ban đầu cho học sinh
  injectedFaults: Array<{
    deviceId: string;
    pinOrPart: string; // VD: "A1-A2", "13-14", "95-96"
    faultMode: "OPEN_CIRCUIT" | "SHORT_CIRCUIT" | "STUCK_CLOSED" | "STUCK_OPEN";
  }>;
  solution: {
    faultyDeviceId: string;
    faultReasonCode: string;
    explanation: string; // Giải thích nguyên lý hiển thị sau khi nộp bài
  };
}
```

### 4.3. Quy trình số hóa giáo trình từ file Word (`.docx`)

Sử dụng công cụ **Pandoc** kết hợp script `scripts/import-docx.ts` để tự động chuyển đổi giáo án Word sẵn có sang bài giảng web:

1. **Lệnh nạp tài liệu:**
   ```bash
   npx tsx scripts/import-docx.ts ./tai-lieu-goc/bai-03-sao-tam-giac.docx bai-03-sao-tam-giac
   ```
2. **Xử lý tự động:**
   * Chuyển đổi các đề mục `Heading 1`, `Heading 2` thành cấu trúc mục lục và mốc phân trang slide trình chiếu.
   * Dịch công thức Equation trong Word sang cú pháp LaTeX (`$...$`) để KaTeX hiển thị.
   * Trích xuất toàn bộ hình ảnh ra `public/images/lessons/` và tự động sửa đường dẫn.
3. **Nhúng mô phỏng tương tác:** Giảng viên mở file `.mdx` vừa sinh ra và chèn thẻ component vào vị trí cần minh họa:
   ```mdx
   <VirtualLab circuitId="star-delta-3p" mode="PRESENTATION" />
   ```

### 4.4. Luồng thực hành lớp học qua QR Code (Không cần tài khoản học sinh)

1. **Chuẩn bị lớp học (1 lần đầu kỳ):** Giảng viên copy danh sách lớp từ Excel (Mã SV, Họ tên) dán vào trang `/admin/classes`.
2. **Giao bài trên lớp:** Giảng viên chọn bài thực hành (chế độ *Luyện tập* hoặc *Kiểm tra pan bệnh*), hệ thống sinh **Mã phiên 6 ký tự** và hiển thị **Mã QR** trên màn chiếu.
3. **Học sinh tham gia:** Dùng camera điện thoại quét QR $\rightarrow$ chọn **Lớp** $\rightarrow$ chọn **Họ tên của mình** (xác nhận 3 số cuối Mã SV và khóa thiết bị theo phiên để tránh chọn nhầm tên) $\rightarrow$ vào thẳng giao diện phòng thí nghiệm ảo.
4. **Đánh giá & Thống kê:** Hệ thống ghi nhận kết quả chẩn đoán pan bệnh, số lần cấp nguồn thử nghiệm, thời gian hoàn thành và tổng hợp biểu đồ tỷ lệ lỗi của cả lớp cho giảng viên.

---

## 5. Thiết kế cơ sở dữ liệu (PostgreSQL trên Neon)

```sql
-- 1. Quản lý lớp học
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,          -- VD: CĐ Điện Công Nghiệp K18A
  academic_year VARCHAR(20) NOT NULL,  -- VD: 2026-2027
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Danh sách học sinh/sinh viên
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  student_code VARCHAR(30) NOT NULL,
  full_name VARCHAR(120) NOT NULL
);

-- 3. Ngân hàng kịch bản pan bệnh
CREATE TABLE fault_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circuit_id VARCHAR(50) NOT NULL,     -- Liên kết với file trong src/circuits/definitions/
  title VARCHAR(200) NOT NULL,
  difficulty VARCHAR(20) NOT NULL,     -- EASY | MEDIUM | HARD
  config JSONB NOT NULL,               -- Lưu chi tiết lỗi tiêm vào mạch
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. Phiên thực hành phát qua QR Code trên lớp
CREATE TABLE practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_code VARCHAR(8) UNIQUE NOT NULL,
  class_id UUID REFERENCES classes(id),
  scenario_id UUID REFERENCES fault_scenarios(id),
  mode VARCHAR(20) NOT NULL,           -- PRACTICE | EXAM
  is_active BOOLEAN DEFAULT TRUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Kết quả thực hành & dò pan của học sinh
CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES practice_sessions(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  diagnosed_device VARCHAR(50) NOT NULL,
  diagnosed_fault VARCHAR(50) NOT NULL,
  is_correct BOOLEAN NOT NULL,
  power_on_count INTEGER DEFAULT 0,    -- Số lần đóng điện kiểm tra
  duration_seconds INTEGER NOT NULL,
  submitted_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(session_id, student_id)
);
```

---

## 6. Lộ trình triển khai & Vận hành trên Vercel

| Giai đoạn | Mục tiêu kỹ thuật | Đầu ra cụ thể |
| :--- | :--- | :--- |
| **Giai đoạn 1: Nền tảng & Giáo trình** | Khởi tạo dự án Next.js + Velite + KaTeX; cài đặt script `import-docx.ts`. | Chuyển đổi xong 1 mô-đun giáo trình từ file Word lên web, trình chiếu mượt trên lớp. |
| **Giai đoạn 2: Lõi mô phỏng & VOM** | Xây dựng `src/core/` (thuật toán BFS, Contactor, Timer, Rơ-le nhiệt, VOM ảo) và thư viện ký hiệu SVG chuẩn IEC. | Hoàn thiện 3 mạch kinh điển (*Khởi động từ đơn*, *Đảo chiều quay*, *Sao - Tam giác*) có đo thông mạch, đo áp. |
| **Giai đoạn 3: Lớp học & QR Code** | Kết nối Neon PostgreSQL + Drizzle ORM; xây dựng trang nhập danh sách lớp, tạo phiên QR và nộp bài. | Học sinh quét QR trên điện thoại, dò pan bệnh và giảng viên xem được bảng điểm tức thì. |
| **Giai đoạn 4: Mở rộng & Tối ưu** | Bổ sung ngân hàng pan bệnh cho các mô-đun khác; tích hợp mô hình 3D tủ điện/động cơ (Three.js) nếu cần. | Hệ thống vận hành ổn định, lưu trữ mã nguồn trên GitHub và tự động deploy qua Vercel. |