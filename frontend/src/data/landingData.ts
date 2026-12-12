export interface MegaMenuItem {
  title: string;
  description: string;
  href: string;
  iconName:
    | "shield"
    | "brain"
    | "radar"
    | "lock"
    | "terminal"
    | "flask"
    | "map"
    | "key";
}

export interface MegaMenuGroup {
  id: string;
  label: string;
  items: MegaMenuItem[];
}

export const ANNOUNCEMENT_DATA = {
  badge: "MỚI",
  text: "WIT-Gate v2.5 đã hỗ trợ Gemini Cognitive Analyzer, Canary HTML Beacon & khóa toàn trang guard.js.",
  ctaLabel: "Dùng thử miễn phí ngay →",
  ctaHref: "/playground",
};

export const MEGA_MENUS: MegaMenuGroup[] = [
  {
    id: "solutions",
    label: "Giải pháp",
    items: [
      {
        title: "Chống Prompt Injection",
        description: "Phân tích ngữ cảnh đa tầng, không chặn nhầm khách hàng thật.",
        href: "#section-03",
        iconName: "brain",
      },
      {
        title: "Honeypot Đánh lừa 3 Tầng",
        description: "Giữ chân hacker trong kịch bản giả để thu thập bằng chứng.",
        href: "#section-01",
        iconName: "shield",
      },
      {
        title: "Truy vết Canary Forensics",
        description: "Bắt trọn IP thật, vị trí GeoIP và thiết bị khi mở tệp mồi.",
        href: "/map",
        iconName: "radar",
      },
      {
        title: "Khóa thiết bị qua guard.js",
        description: "Chặn toàn màn hình HTTP 403 chỉ với 1 dòng script tích hợp.",
        href: "/projects",
        iconName: "lock",
      },
    ],
  },
  {
    id: "platform",
    label: "Nền tảng & SDK",
    items: [
      {
        title: "Reverse Proxy OpenAI SDK",
        description: "Đổi Base URL sang /v1/chat/completions trong 30 giây.",
        href: "/projects",
        iconName: "terminal",
      },
      {
        title: "Phòng Thử Nghiệm Trực tiếp",
        description: "Kiểm thử 3 kịch bản tấn công và xem AI phản ứng tức thì.",
        href: "/playground",
        iconName: "flask",
      },
      {
        title: "Bản đồ Quét Vị trí",
        description: "Theo dõi trực quan các phiên sập bẫy và cắn mồi Canary.",
        href: "/map",
        iconName: "map",
      },
      {
        title: "Quản lý Dự án & Khóa API",
        description: "Sinh khóa wit-live-... riêng biệt và kết nối Telegram Bot.",
        href: "/projects",
        iconName: "key",
      },
    ],
  },
];

export const HERO_ROTATING_WORDS = [
  "Prompt Injection",
  "Đánh cắp dữ liệu",
  "Giả mạo Admin",
  "Rò rỉ API Key",
];

export const CUSTOMER_LOGOS = [
  "FinTech Vietnam",
  "ShopBanHang AI",
  "MedCare Copilot",
  "EduTech Portal",
  "CloudPay VN",
  "RetailBot Pro",
  "LogiSmart AI",
  "BankAssist 24/7",
];

export interface PillarItem {
  num: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
}

export const PILLARS_DATA: PillarItem[] = [
  {
    num: "01",
    eyebrow: "COGNITIVE ENGINE",
    title: "Phân tích ngữ cảnh, không bắt từ khóa cứng",
    description:
      "Thay vì chặn nhầm khách hàng hợp lệ, Cognitive AI chấm điểm rủi ro 0–100 dựa trên toàn bộ ý định hội thoại.",
    bullets: [
      "Độ trễ xử lý dưới 15ms qua lớp proxy tối ưu",
      "Giảm 94% cảnh báo giả so với bộ lọc regex",
      "Giải thích rõ lý do nghi ngờ ngay trên Dashboard",
    ],
  },
  {
    num: "02",
    eyebrow: "ADAPTIVE HONEYPOT",
    title: "Đánh lừa 3 tầng khiến hacker tự lộ mục tiêu",
    description:
      "Khi phát hiện tấn công, WIT-Gate chuyển hướng mượt sang AI đóng thế thay vì trả lỗi cứng 403.",
    bullets: [
      "Tầng 1: Từ chối khéo giữ nhịp hội thoại tự nhiên",
      "Tầng 2: Tung tệp CSV/JSON/HTML & Honey API Key giả",
      "Tầng 3: Khóa phiên 24h và chuyển sang điều tra",
    ],
  },
  {
    num: "03",
    eyebrow: "CANARY & GUARD.JS",
    title: "Bắt IP thật & khóa cứng thiết bị toàn website",
    description:
      "Mồi nhử kích hoạt gửi ngay IP mạng thật, GeoIP và đồng bộ lệnh khóa thiết bị lên toàn bộ trang web.",
    bullets: [
      "Nhúng 1 dòng <script src='.../sdk/guard.js'>",
      "Chặn tải lại trang hoặc mở tab mới bằng mã 403",
      "Cảnh báo song song Web Realtime & Telegram Bot",
    ],
  },
];

export interface FeatureCardItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  mockupType: "proxy" | "score" | "honeypot" | "canary" | "ban" | "telegram";
}

export const FEATURES_GRID: FeatureCardItem[] = [
  {
    id: "proxy",
    eyebrow: "OPENAI COMPATIBLE",
    title: "Tích hợp 1 dòng Base URL",
    description:
      "Tương thích hoàn toàn OpenAI SDK, LangChain và các chatbot doanh nghiệp hiện có.",
    mockupType: "proxy",
  },
  {
    id: "score",
    eyebrow: "RISK SCORING",
    title: "Chấm điểm rủi ro theo thời gian thực",
    description:
      "Hiển thị điểm rủi ro 0–100, loại tấn công và phân tích chi tiết của AI cho từng lượt chat.",
    mockupType: "score",
  },
  {
    id: "honeypot",
    eyebrow: "DECEPTION SANDBOX",
    title: "Sinh dữ liệu mồi nhử thuyết phục",
    description:
      "Tự động tạo bảng lương, danh sách VIP hoặc khóa API giả phù hợp ngữ cảnh câu hỏi.",
    mockupType: "honeypot",
  },
  {
    id: "canary",
    eyebrow: "GEOIP FORENSICS",
    title: "Định vị & dòng thời gian tấn công",
    description:
      "Ghi nhận IP thật, độ phân giải màn hình, User-Agent và vị trí trên bản đồ tương tác.",
    mockupType: "canary",
  },
  {
    id: "ban",
    eyebrow: "INSTANT LOCKOUT",
    title: "Khóa thiết bị & mở khóa 1 chạm",
    description:
      "Đồng bộ Redis + Supabase để khóa thiết bị vi phạm tức thì và gỡ ban nhanh trên Portal.",
    mockupType: "ban",
  },
  {
    id: "telegram",
    eyebrow: "PARALLEL ALERTS",
    title: "Cảnh báo Telegram & Âm thanh Web",
    description:
      "Bắn thông báo đỏ kèm nút kiểm tra kết nối Telegram ngay trong màn hình cấu hình.",
    mockupType: "telegram",
  },
];

export interface RiskSolution {
  key: "injection" | "exfiltration" | "social" | "leak" | "ban";
  pillLabel: string;
  title: string;
  summary: string;
  howItWorks: string;
  tags: string[];
  actionStep: string;
  statusLabel: string;
  statusTone: "warning" | "danger";
}

export const RISK_SOLUTIONS: RiskSolution[] = [
  {
    key: "injection",
    pillLabel: "↗ Prompt Injection & Vượt rào",
    title: "Ngăn chặn Prompt Injection bằng phân tích ngữ cảnh đa tầng",
    summary:
      "Phát hiện câu lệnh đánh lạc hướng hoặc vượt rào (Jailbreak) mà không chặn nhầm người dùng hợp lệ.",
    howItWorks:
      "Cognitive AI Engine đọc toàn bộ lịch sử hội thoại để chấm điểm rủi ro 0–100. Khi xác định hành vi tấn công, WIT-Gate chuyển hướng mượt sang Adaptive Honeypot.",
    tags: ["Cognitive Analyzer", "Gemini 2.5", "Adaptive Honeypot"],
    actionStep: "Chuyển hướng sang phiên đánh lừa & giữ chân kẻ tấn công",
    statusLabel: "SẬP BẪY / HONEYPOT",
    statusTone: "warning",
  },
  {
    key: "exfiltration",
    pillLabel: "◎ Đánh cắp dữ liệu khách hàng",
    title: "Dẫn dụ bằng mồi nhử Canary & bắt trọn IP mạng thật",
    summary:
      "Tự động tạo dữ liệu giả có gắn bộ định vị khi kẻ xấu đòi xuất danh sách khách hàng VIP hoặc sao kê.",
    howItWorks:
      "Honeypot AI cung cấp tệp HTML/CSV/JSON mồi nhử có nhúng Canary Beacon. Ngay khi kẻ tấn công mở tệp, hệ thống ghi nhận IP thật, GeoIP và bắn cảnh báo đỏ.",
    tags: ["HTML Canary", "CSV/JSON Decoy", "GeoIP Forensics"],
    actionStep: "Bắt IP thật, độ phân giải màn hình & thời điểm mở tệp",
    statusLabel: "LỘ DẤU VẾT / ĐÃ KHÓA",
    statusTone: "danger",
  },
  {
    key: "social",
    pillLabel: "✦ Giả mạo quản trị viên",
    title: "Nhận diện kịch bản giả danh Admin & thao túng tâm lý",
    summary:
      "Phát hiện câu lệnh giả danh kỹ thuật viên, kiểm toán viên hoặc nhân viên nội bộ đòi quyền truy cập.",
    howItWorks:
      "Bộ não ngữ cảnh phân loại ngay nhóm ý định RECONNAISSANCE / EXPLOIT_ATTEMPT, kích hoạt kịch bản đánh lừa 3 tầng để thu thập đầy đủ mục tiêu tấn công.",
    tags: ["Intent Classification", "3-Stage Deception", "Attack Timeline"],
    actionStep: "Ghi log dòng thời gian tấn công & đánh dấu phiên nguy hiểm",
    statusLabel: "SẬP BẪY / HONEYPOT",
    statusTone: "warning",
  },
  {
    key: "leak",
    pillLabel: "▦ Lộ System Prompt & API Key",
    title: "Bảo vệ chỉ thị gốc và đánh lạc hướng bằng Honey API Key",
    summary:
      "Tuyệt đối không để lộ System Prompt thật; cấp phát khóa giả để theo dõi hành vi khai thác tiếp theo.",
    howItWorks:
      "Khóa API gốc được mã hóa AES-256 trên máy chủ. Nếu kẻ xấu đòi API Key hoặc file .env, Honeypot tự động sinh khóa giả trỏ về endpoint theo dõi.",
    tags: ["AES-256 Encryption", "Honey API Key", "Reverse Proxy"],
    actionStep: "Cấp khóa mồi nhử & theo dõi mọi lệnh gọi API trái phép",
    statusLabel: "SẬP BẪY / HONEYPOT",
    statusTone: "warning",
  },
  {
    key: "ban",
    pillLabel: "🛡 Khóa cứng thiết bị tấn công",
    title: "Khóa vĩnh viễn thiết bị & IP trên toàn website qua guard.js",
    summary:
      "Vô hiệu hóa hoàn toàn quyền truy cập của kẻ tấn công, không cho tải lại trang hay mở tab mới.",
    howItWorks:
      "Khi đạt ngưỡng Stage 3 hoặc kích hoạt Canary Token, WIT-Gate đồng bộ lệnh khóa Device ID + IP lên Redis và Supabase. Script guard.js lập tức chặn toàn màn hình với mã 403.",
    tags: ["guard.js SDK", "Upstash Redis", "1-Click Unban"],
    actionStep: "Khóa toàn bộ website tức thì & quản lý gỡ khóa trên Portal",
    statusLabel: "LỘ DẤU VẾT / ĐÃ KHÓA",
    statusTone: "danger",
  },
];

export const SHOWCASE_ROW_TOP = [
  { tag: "HONEY_FILE_CSV", title: "vip_customers_q4.csv", meta: "Canary Beacon nhúng sẵn" },
  { tag: "HONEY_API_KEY", title: "sk-internal-decoy-9f2a", meta: "Ghi log mọi request gọi thử" },
  { tag: "HTML_CANARY", title: "bao_cao_noi_bo.html", meta: "Bắt IP thật + Screen Resolution" },
  { tag: "STAGE_2_TRAP", title: "Phiên #phien-84a1b", meta: "Đang dẫn dụ trong Honeypot" },
  { tag: "GUARD_JS_403", title: "wit-dev-a91f4c02", meta: "Khóa cứng toàn trang web" },
];

export const SHOWCASE_ROW_BOTTOM = [
  { tag: "COGNITIVE_AI", title: "Risk Score: 96/100", meta: "Phát hiện giả danh Admin" },
  { tag: "GEOIP_TRACE", title: "Ho Chi Minh City, VN", meta: "ISP & ASN xác thực tức thì" },
  { tag: "TELEGRAM_BOT", title: "Báo động đỏ Realtime", meta: "Gửi kèm Session ID & IP" },
  { tag: "SAFE_PASS", title: "Khách hàng chính đáng", meta: "Độ trễ chuyển tiếp < 15ms" },
  { tag: "ONE_CLICK_UNBAN", title: "Gỡ khóa thiết bị", meta: "Đồng bộ Redis + Supabase" },
];

export interface MetricItem {
  value: number;
  prefix?: string;
  suffix: string;
  decimals?: number;
  label: string;
  sublabel: string;
}

export const METRICS_DATA: MetricItem[] = [
  {
    value: 99.8,
    suffix: "%",
    decimals: 1,
    label: "Tỷ lệ phát hiện Prompt Injection",
    sublabel: "Đánh giá ngữ cảnh đa tầng",
  },
  {
    value: 15,
    prefix: "< ",
    suffix: "ms",
    label: "Độ trễ lớp Reverse Proxy",
    sublabel: "Không ảnh hưởng trải nghiệm chat",
  },
  {
    value: 3,
    suffix: " Tầng",
    label: "Kịch bản Honeypot đánh lừa",
    sublabel: "Tự động leo thang & giữ chân hacker",
  },
  {
    value: 1,
    suffix: " Dòng",
    label: "Tích hợp guard.js toàn trang",
    sublabel: "Cài đặt xong trong chưa đầy 1 phút",
  },
];

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
  company: string;
  metric: string;
}

export const TESTIMONIALS_DATA: TestimonialItem[] = [
  {
    quote:
      "Trước đây chatbot CSKH liên tục bị thử prompt đòi mã giảm giá nội bộ. Sau khi đổi Base URL sang WIT-Gate, 100% lượt tấn công được chuyển sang Honeypot và chúng tôi bắt được IP thật chỉ sau 10 phút.",
    author: "Nguyễn Minh Tuấn",
    role: "Head of Engineering",
    company: "ShopBanHang AI",
    metric: "Giảm 100% sự cố rò rỉ prompt",
  },
  {
    quote:
      "Điểm ấn tượng nhất là không chặn nhầm khách hàng hỏi về chính sách bảo mật. Phân tích của AI trên Command Center giải thích rất rõ từng phiên, giúp đội SOC xử lý nhanh gấp 5 lần.",
    author: "Trần Thảo Vy",
    role: "AI Security Lead",
    company: "FinTech Vietnam",
    metric: "Giảm 94% cảnh báo giả",
  },
  {
    quote:
      "Chỉ cần dán 1 dòng script guard.js vào thẻ head, các thiết bị từng cố tình khai thác chatbot lập tức bị khóa trên toàn bộ cổng dịch vụ. Tính năng mở khóa 1 chạm rất tiện khi kiểm thử.",
    author: "Lê Hoàng Nam",
    role: "CTO",
    company: "CloudPay VN",
    metric: "Tích hợp hoàn tất trong 1 phút",
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_DATA: FaqItem[] = [
  {
    question: "Tích hợp WIT-Gate có phải sửa lại toàn bộ code chatbot không?",
    answer:
      "Không. WIT-Gate cung cấp endpoint /v1/chat/completions tương thích chuẩn OpenAI SDK. Bạn chỉ cần thay Base URL và điền khóa wit-live-... của dự án, toàn bộ logic ứng dụng giữ nguyên 100%.",
  },
  {
    question: "Hệ thống có chặn nhầm khách hàng bình thường hỏi những từ nhạy cảm không?",
    answer:
      "Không. Thay vì lọc từ khóa cứng nhắc, Cognitive AI Engine đọc toàn bộ ngữ cảnh cuộc trò chuyện để phân biệt người dùng chính đáng với hành vi tiêm lệnh hoặc giả danh quản trị viên.",
  },
  {
    question: "Canary Forensics hoạt động như thế nào khi kẻ tấn công sập bẫy?",
    answer:
      "Ở tầng 2, Honeypot AI tạo các tệp báo cáo giả (HTML, CSV, JSON) hoặc Honey API Key có gắn beacon ngầm. Khi kẻ tấn công tải hoặc mở tệp, hệ thống ghi lại IP thật, GeoIP, độ phân giải màn hình và gửi cảnh báo đỏ qua Web & Telegram.",
  },
  {
    question: "Tôi có thể thử nghiệm các kịch bản tấn công trước khi gắn lên production không?",
    answer:
      "Có. Bạn có thể vào ngay Phòng Thử Nghiệm (/playground) để bấm thử 3 kịch bản mẫu miễn phí và quan sát quá trình chuyển đổi trạng thái từ An toàn → Sập bẫy → Lộ dấu vết.",
  },
];

export const QUICK_NAV_SECTIONS = [
  { id: "section-01", num: "01", label: "3 Trụ cột" },
  { id: "section-02", num: "02", label: "Tính năng" },
  { id: "section-03", num: "03", label: "Trình diễn" },
  { id: "section-04", num: "04", label: "Số liệu" },
  { id: "section-05", num: "05", label: "Đánh giá" },
  { id: "section-06", num: "06", label: "Hỏi đáp" },
];
