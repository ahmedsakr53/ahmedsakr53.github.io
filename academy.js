/* Academy pages. Loaded only when a visitor opens #/academy. No images, no video until Play is pressed. */
(function () {
  // Videos, visibility and status come from /academy/config (managed in the admin dashboard).
  var TRACKS = [
    { id: 'cyber', ico: 'navShield', ar: 'أمنك الرقمي ببساطة', en: 'Digital Safety, Made Simple',
      dAr: 'من الصفر لحد ما تحمي نفسك وأهلك على النت. بدون مصطلحات معقدة.', dEn: 'From zero to protecting yourself and your family online. No jargon.',
      eps: [
        ['إيه هو الأمن السيبراني وليه يهمك انت', 'What cybersecurity is and why it matters to you'],
        ['كلمات السر والتحقق بخطوتين', 'Passwords and two-step verification'],
        ['اللينكات المزيفة والنصب (phishing)', 'Fake links and phishing'],
        ['التحقق بخطوتين', 'Two-step verification'],
        ['الواي فاي العام', 'Public Wi-Fi'],
        ['الفيروسات والفدية', 'Viruses and ransomware'],
        ['حماية الموبايل', 'Mobile protection'],
        ['الخصوصية والتتبع', 'Privacy and tracking'],
        ['إزاي الهكر بيشتغل فعلاً', 'How a hacker really works'],
        ['هجمات متقدمة والتصدي لها', 'Advanced attacks and how to stop them']] },
    { id: 'code', ico: 'icBraces', ar: 'جافاسكريبت من الصفر', en: 'JavaScript from Scratch',
      dAr: 'لغة الويب كلها: من أول سكربت لحد تطبيق Todo كامل، وبتجرّب كل حاجة لايف.', dEn: 'The language of the web: from your first script to a full Todo app, with everything tried live.',
      eps: [
        ['ليه جافاسكريبت؟ وأول سكربت بـ Node', 'Why JavaScript? Your first script with Node'],
        ['المتغيرات والأنواع: let وconst وtypeof', 'Variables and types: let, const and typeof'],
        ['الشروط والحلقات: if وfor وwhile', 'Conditions and loops: if, for and while'],
        ['الدوال: function وarrow وscope', 'Functions: function, arrow and scope'],
        ['المصفوفات: map وfilter وreduce', 'Arrays: map, filter and reduce'],
        ['الكائنات وJSON: objects وdestructuring', 'Objects and JSON: objects and destructuring'],
        ['الـ DOM: تتحكم في الصفحة', 'The DOM: control the page'],
        ['الأحداث والفورمات: events وlocalStorage', 'Events and forms: events and localStorage'],
        ['async وfetch وPromises', 'async, fetch and Promises'],
        ['المشروع النهائي: Todo app كاملة', 'Final project: a complete Todo app']] },
    { id: 'net', ico: 'navGlobe', ar: 'شبكات من الصفر', en: 'Networking from Scratch',
      dAr: 'إزاي الإنترنت بيشتغل فعلاً، خطوة خطوة وبأمثلة من حياتك.', dEn: 'How the internet really works, step by step, with everyday examples.',
      eps: [
        ['رحلة الضغطة', 'A Click\'s Journey', 'إيه اللي بيحصل من لحظة ما تضغط على رابط لحد ما الصفحة تفتح.', 'What happens from the moment you click a link until the page opens.'],
        ['العناوين والأسماء', 'Addresses and Names', 'الآي بي (خاص/عام) والدي إن إس، وإزاي تلاقي مشكلتك لو واحد منهم وقع.', 'IP (private/public) and DNS, and how to find your problem when one of them fails.'],
        ['جوه بيتك', 'Inside Your Home', 'الراوتر والسويتش والأكسس بوينت، كل واحد بيعمل إيه، وإزاي تختار الجهاز وتحطه صح.', 'Router, switch and access point: what each does, and how to pick and place the right device.'],
        ['الواي فاي من جوه', 'Wi-Fi From the Inside', '2.4 و5 جيجا، القنوات، الحماية، شبكة الضيوف، وقياس الإشارة.', '2.4 and 5 GHz, channels, security, a guest network, and measuring signal.'],
        ['ليه النت بطيء', 'Why Is the Internet Slow', 'السرعة غير التأخير، وخطوات مرتبة تلاقي بيها السبب بالأرقام.', 'Speed is not latency, plus ordered steps to find the cause with numbers.'],
        ['البروتوكولات والتشفير', 'Protocols and Encryption', 'يعني إيه HTTP وHTTPS والقفل الأخضر، وإزاي بياناتك بتتحمي وهي ماشية.', 'What HTTP, HTTPS and the green lock mean, and how your data is protected in transit.'],
        ['النات والفايروول والبورتات', 'NAT, Firewalls and Ports', 'إزاي أجهزة البيت كلها بتشارك عنوان واحد، وإيه اللي الفايروول بيسمح بيه وبيمنعه.', 'How all home devices share one address, and what a firewall allows and blocks.'],
        ['تقسيم الشبكات', 'Network Segmentation', 'شبكات فرعية وVLAN بشكل مبسط، وعزل أجهزة البيت الذكية والضيوف.', 'Subnets and VLANs made simple, and isolating smart-home devices and guests.'],
        ['أدوات التشخيص', 'Diagnostic Tools', 'ping وtraceroute وnslookup والـIP config، وإزاي تقرأ نتايجها وتحدد العطل.', 'ping, traceroute, nslookup and ipconfig, and how to read results and locate the fault.'],
        ['تصميم شبكة مكتب', 'Designing an Office Network', 'مكتب صغير من الصفر، مع VPN ومراقبة، واختبار وشهادة تكمل بيها.', 'A small office from scratch, with VPN and monitoring, plus an exam and certificate.']] },
    { id: 'linux', ico: 'icTerm', ar: 'لينكس من الصفر', en: 'Linux from Scratch',
      dAr: 'تتعلم التيرمنال وأوامر لينكس خطوة خطوة، من غير خبرة قبل كده.', dEn: 'Learn the terminal and Linux commands step by step, with no prior experience.',
      eps: [
        ['ليه لينكس؟', 'Why Linux?'],
        ['الترمنال بعمق', 'The terminal in depth'],
        ['الملفات والمجلدات', 'Files and folders'],
        ['الصلاحيات والمستخدمين', 'Permissions and users'],
        ['البحث والتحكم في النص', 'Searching and controlling text'],
        ['العمليات والموارد', 'Processes and resources'],
        ['تنصيب البرامج', 'Installing software'],
        ['سكربتات Bash', 'Bash scripts'],
        ['الشبكة من التيرمنال', 'Networking from the terminal'],
        ['أمان السيرفر والمشروع النهائي', 'Server security and the final project']] },
    { id: 'py', ico: 'python', ar: 'بايثون من الصفر', en: 'Python from Scratch',
      dAr: 'أسهل لغة تبدأ بيها البرمجة، من أول سطر لحد مشروع صغير بتعمله بنفسك.', dEn: 'The friendliest language to start with, from your first line to a small project you build yourself.',
      eps: [
        ['بايثون يعني إيه وإزاي تبدأ', 'What Python is and how to start'],
        ['المتغيرات وأنواع البيانات', 'Variables and data types'],
        ['الشروط واتخاذ القرار', 'Conditions and decision making'],
        ['التكرار واللوبس', 'Repetition and loops'],
        ['القوائم والقواميس', 'Lists and dictionaries'],
        ['الدوال', 'Functions'],
        ['الملفات والأخطاء', 'Files and errors'],
        ['المكتبات والبيئات', 'Libraries and environments'],
        ['البرمجة الكائنية', 'Object-oriented programming'],
        ['مشروع ختامي وتحدي', 'Final project and challenge']] },
    { id: 'git', ico: 'icGit', ar: 'جيت وجيت هاب من الصفر', en: 'Git and GitHub from Scratch',
      dAr: 'تتعلم تحفظ شغلك وتتابع تغييراته وتشتغل مع فريق، من أول أمر لحد مشروعك على جيت هاب.', dEn: 'Learn to save your work, track changes and collaborate, from your first command to your own project on GitHub.',
      eps: [
        ['ليه Git وأول repository', 'Why Git? Your first repository'],
        ['التاريخ والرجوع في الزمن', 'History and time travel'],
        ['الفروع: branch وswitch', 'Branches: branch and switch'],
        ['الدمج وحل merge conflicts', 'Merging and resolving conflicts'],
        ['GitHub: remote وpush وpull وSSH key', 'GitHub: remote, push, pull and SSH key'],
        ['clone وfork وPull Request', 'clone, fork and Pull Request'],
        ['rebase وstash', 'rebase and stash'],
        ['.gitignore المتقدم وإدارة الأسرار وتنضيف التاريخ', 'Advanced .gitignore, secrets and cleaning history'],
        ['أخطاء الكوارث: reset وrevert وreflog وسر مسرب', 'Disaster mistakes: reset, revert, reflog and a leaked secret'],
        ['المشروع النهائي', 'Final project']] },
    { id: 'websec', ico: 'icBug', ar: 'أمن تطبيقات الويب', en: 'Web Application Security',
      dAr: 'إزاي المواقع بتتخترق وإزاي تحميها: ثغرات الويب الشائعة من ناحية البرمجة والدفاع.', dEn: 'How websites get attacked and how to defend them: the common web vulnerabilities from the code and defence side.',
      eps: [
        ['إزاي الويب بيشتغل ونقاط الضعف', 'How the web works and where it breaks'],
        ['حقن SQL ودفاعها', 'SQL injection and its defense'],
        ['XSS', 'XSS'],
        ['CSRF', 'CSRF'],
        ['Hashing وbcrypt', 'Hashing and bcrypt'],
        ['الجلسات وJWT', 'Sessions and JWT'],
        ['الصلاحيات وIDOR', 'Permissions and IDOR'],
        ['رفع الملفات', 'File uploads'],
        ['Headers وHTTPS وCORS', 'Headers, HTTPS and CORS'],
        ['مشروع التأمين', 'Hardening project']] },
    { id: 'sql', ico: 'icDb', ar: 'قواعد البيانات SQL من الصفر', en: 'SQL Databases from Scratch',
      dAr: 'تتعلم تخزن البيانات وتسأل عنها بلغة SQL، من أول جدول لحد استعلامات حقيقية.', dEn: 'Learn to store and query data with SQL, from your first table to real queries.',
      eps: [
        ['إيه هي قاعدة البيانات', 'What a database is'],
        ['SELECT وWHERE', 'SELECT and WHERE'],
        ['ORDER BY وLIMIT', 'ORDER BY and LIMIT'],
        ['INSERT وUPDATE وDELETE', 'INSERT, UPDATE and DELETE'],
        ['JOINs', 'JOINs'],
        ['GROUP BY', 'GROUP BY'],
        ['Subqueries', 'Subqueries'],
        ['Indexes وEXPLAIN', 'Indexes and EXPLAIN'],
        ['Transactions', 'Transactions'],
        ['Normalization ومشروع مكتبة', 'Normalization and a library project']] },
    { id: 'api', ico: 'icApi', ar: 'بناء APIs بلغة بايثون', en: 'Building APIs with Python',
      dAr: 'تبني واجهة برمجية كاملة بلغة بايثون، من أول مسار لحد خدمة تقدر تربط بيها أي تطبيق.', dEn: 'Build a complete API in Python, from your first endpoint to a service any app can connect to.',
      eps: [
        ['مقدمة في بناء API بـ FastAPI', 'Intro to building an API with FastAPI'],
        ['أول مسار: التثبيت والربط والتوثيق التلقائي', 'Your first route: install, bind and auto docs'],
        ['مُعاملات المسار والاستعلام', 'Path and query parameters'],
        ['بيانات الطلب والتحقق (Request Body)', 'Request body and validation'],
        ['الإنشاء والقراءة والتعديل والحذف (CRUD)', 'Create, read, update, delete (CRUD)'],
        ['ربط الـ API بقاعدة بيانات SQLite', 'Connecting the API to a SQLite database'],
        ['معالجة الأخطاء وأكواد الحالة', 'Error handling and status codes'],
        ['المصادقة: تشفير كلمة السر وتوكن JWT', 'Authentication: password hashing and JWT'],
        ['الـ Middleware وحدود الاستخدام', 'Middleware and rate limiting'],
        ['المشروع الكامل: واجهة API للمهام', 'The full project: a Tasks API']] },
    { id: 'ai', ico: 'icAi', ar: 'الذكاء الاصطناعي للمبرمجين', en: 'AI for Programmers',
      dAr: 'مسار عملي للمبرمجين بيبدأ من فكرة الموديل وإزاي بيشتغل، وبيمشي خطوة خطوة لحد مشروع كامل يرد على أسئلة من مستنداتك بمصادر.', dEn: 'A hands-on path for programmers: from how a model works, step by step, to a full project that answers questions from your documents with sources.',
      eps: [
        ['إيه هو الذكاء الاصطناعي وإزاي بيشتغل', 'What AI is and how it works'],
        ['أول اتصال بموديل من كودك', 'Your first model call from code'],
        ['التعليمات كأنها كود', 'Prompts as code'],
        ['المخرجات المنظمة واستدعاء الدوال', 'Structured output and function calling'],
        ['التضمينات والبحث الدلالي', 'Embeddings and semantic search'],
        ['التوليد المعزز بالاسترجاع', 'Retrieval-augmented generation'],
        ['الوكلاء والأدوات', 'Agents and tools'],
        ['التقييم والاختبار', 'Evaluation and testing'],
        ['التكلفة والسرعة والأمان', 'Cost, speed and safety'],
        ['مشروع كامل واختبار نهائي', 'A full project and the final exam']] }
  ];
  function find(id) { for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i]; return null; }
  function n(x, ar) { return ar ? String(x).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) : String(x); }
  var DEF = { 'py-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-1.mp4', 'py-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-2.mp4', 'py-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-3.mp4', 'py-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-4.mp4', 'py-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-5.mp4', 'py-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-6.mp4', 'py-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-7.mp4', 'py-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-8.mp4', 'py-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-9.mp4', 'py-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/py-10.mp4', 'linux-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-1.mp4', 'linux-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-2.mp4', 'linux-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-3.mp4', 'linux-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-4.mp4', 'linux-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-5.mp4', 'linux-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-6.mp4', 'linux-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-7.mp4', 'linux-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-8.mp4', 'linux-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-9.mp4', 'linux-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/linux-10.mp4', 'code-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-1.mp4', 'code-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-2.mp4', 'code-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-3.mp4', 'code-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-4.mp4', 'code-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-5.mp4', 'code-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-6.mp4', 'code-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-7.mp4', 'code-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-8.mp4', 'code-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-9.mp4', 'code-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/code-10.mp4', 'git-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-1.mp4', 'git-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-2.mp4', 'git-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-3.mp4', 'git-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-4.mp4', 'git-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-5.mp4', 'git-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-6.mp4', 'git-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-7.mp4', 'git-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-8.mp4', 'git-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-9.mp4', 'git-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/git-10.mp4', 'websec-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-1.mp4', 'websec-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-2.mp4', 'websec-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-3.mp4', 'websec-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-4.mp4', 'websec-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-5.mp4', 'websec-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-6.mp4', 'websec-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-7.mp4', 'websec-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-8.mp4', 'websec-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-9.mp4', 'websec-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/websec-10.mp4', 'net-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-1.mp4', 'net-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-2.mp4', 'net-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-3.mp4', 'net-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-4.mp4', 'net-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-5.mp4', 'net-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-6.mp4', 'net-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-7.mp4', 'net-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-8.mp4', 'net-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-9.mp4', 'net-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/net-10.mp4', 'cyber-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-1.mp4', 'cyber-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-2.mp4', 'cyber-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-3.mp4', 'cyber-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-4.mp4', 'cyber-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-5.mp4', 'cyber-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-6.mp4', 'cyber-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-7.mp4', 'cyber-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-8.mp4', 'cyber-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-9.mp4', 'cyber-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/cyber-10.mp4' , 'sql-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-1.mp4', 'sql-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-2.mp4', 'sql-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-3.mp4', 'sql-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-4.mp4', 'sql-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-5.mp4', 'sql-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-6.mp4', 'sql-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-7.mp4', 'sql-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-8.mp4', 'sql-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-9.mp4', 'sql-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/sql-10.mp4', 'api-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-1.mp4', 'api-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-2.mp4', 'api-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-3.mp4', 'api-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-4.mp4', 'api-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-5.mp4', 'api-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-6.mp4', 'api-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-7.mp4', 'api-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-8.mp4', 'api-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-9.mp4', 'api-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/api-10.mp4', 'ai-1': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-1.mp4', 'ai-2': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-2.mp4', 'ai-3': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-3.mp4', 'ai-4': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-4.mp4', 'ai-5': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-5.mp4', 'ai-6': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-6.mp4', 'ai-7': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-7.mp4', 'ai-8': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-8.mp4', 'ai-9': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-9.mp4', 'ai-10': 'https://github.com/ahmedsakr53/ahmedsakr53.github.io/releases/download/media-v1/ai-10.mp4' };
  var CFG = null, SEL = 0, SEL_T = '';
  function ep(tid, i) {
    var k = tid + '-' + (i + 1), e = (CFG && CFG.eps && CFG.eps[k]) || (DEF[k] ? { mp4: DEF[k] } : {});
    var has = !!(e.yt || e.mp4);
    return { hidden: e.status === 'hidden', live: has && e.status !== 'soon', yt: e.yt || '', mp4: e.mp4 || '' };
  }
  var NEED = 60, ARL = true;
  function prog(tid) { try { return JSON.parse(localStorage.getItem('pf-acad-' + tid) || '[]'); } catch (e) { return []; } }
  function mark(tid, i) { var a = prog(tid); if (a.indexOf(i) === -1) { a.push(i); try { localStorage.setItem('pf-acad-' + tid, JSON.stringify(a)); } catch (e) {} try { fetch('https://saqr-ahmed.ahmedsakr5326.workers.dev/academy/view', { method: 'POST', body: JSON.stringify({ t: tid, i: i + 1 }), keepalive: true }); } catch (e) {} } try { localStorage.setItem('pf-acad-last', JSON.stringify({ t: tid })); } catch (e) {} return a; }
  // v214: an episode opens when the previous episode's checkpoint question is answered right.
  var API = 'https://saqr-ahmed.ahmedsakr5326.workers.dev', CK = {};
  function ckGet(tid) {
    var k = 'pf-acad-ck-' + tid, raw = null;
    try { raw = localStorage.getItem(k); } catch (e) { return []; }
    if (raw === null) { var seed = prog(tid); try { localStorage.setItem(k, JSON.stringify(seed)); } catch (e) {} return seed; }
    try { var a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function ckSet(tid, arr) { try { localStorage.setItem('pf-acad-ck-' + tid, JSON.stringify(arr)); } catch (e) {} }
  function ckDone(tid, i) { return ckGet(tid).indexOf(i) !== -1; }
  function ptsOf(tid) {
    var ex = 0; try { var c = JSON.parse(localStorage.getItem('pf-cert-' + tid) || 'null'); if (c) ex = +c.score || 0; } catch (e) {}
    return 10 * ckGet(tid).length + 10 * ex + 10 * daysGet(tid).length + attPts();
  }
  function ptokGet(tid) { try { return localStorage.getItem('pf-acad-ptok-' + tid) || ''; } catch (e) { return ''; } }
  // v217: question of the day + a quiet day streak (device only, never scolds anyone)
  function dayKey() { return new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10); }
  function ydayKey() { return new Date(Date.now() + 2 * 3600000 - 86400000).toISOString().slice(0, 10); }
  function streakRaw() { try { var s = JSON.parse(localStorage.getItem('pf-acad-streak') || 'null'); return s && s.d ? s : { d: '', n: 0 }; } catch (e) { return { d: '', n: 0 }; } }
  function streakLive() {
    var s = streakRaw(), t = dayKey();
    if (s.d === t) return s.n || 1;
    return s.d === ydayKey() ? (s.n || 1) : 0;
  }
  function dailyGot(tid) { return daysGet(tid).indexOf(dayKey()) !== -1; }
  // v220 fix: points must never drop — keep every day the visitor answered, not just today
  function daysGet(tid) {
    var k = 'pf-acad-days-' + tid, raw = null;
    try { raw = localStorage.getItem(k); } catch (e) { return []; }
    if (raw === null) {
      var seed = [];
      try { var old = JSON.parse(localStorage.getItem('pf-acad-day-' + tid) || 'null'); if (old && old.d) seed.push(String(old.d)); } catch (e) {}
      try { localStorage.setItem(k, JSON.stringify(seed)); } catch (e) {}
      return seed;
    }
    try { var a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function daysAdd(tid, d) {
    var a = daysGet(tid);
    if (a.indexOf(d) === -1) { a.push(d); try { localStorage.setItem('pf-acad-days-' + tid, JSON.stringify(a)); } catch (e) {} }
    return a;
  }
  function streakTxt(n, ar) {
    if (!ar) return n + (n === 1 ? ' day' : ' days');
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومين';
    return String(n).replace(/\d/g, function (x) { return '٠١٢٣٤٥٦٧٨٩'[x]; }) + (n <= 10 ? ' أيام' : ' يوم');
  }
  // v228: تسجيل حضور يومي — نفس رقم النقط ونفس السلسلة (مفيش نظام موازي)
  function attOn() { try { var f = window.pfFeat ? window.pfFeat('checkin') : null; return !!(f && f.on === true); } catch (e) { return false; } }
  function attStep() { try { var f = window.pfFeat ? window.pfFeat('checkin') : null; var v = f && +f.pts; return v > 0 ? v : 5; } catch (e) { return 5; } }
  function attDays() { try { var a = JSON.parse(localStorage.getItem('pf-acad-att') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function attGot() { return attDays().indexOf(dayKey()) !== -1; }
  function attPts() {
    var a = attDays().slice().sort(), pts = 0, run = 0, prev = 0, step = attStep();
    for (var i = 0; i < a.length; i++) {
      var d = a[i], t = Date.parse(d + 'T00:00:00Z');
      if (!t) continue;
      run = prev && (t - prev) === 86400000 ? run + 1 : 1;
      pts += (run % 7 === 0) ? 20 : step;
      prev = t;
    }
    return pts;
  }
  function attStreak() {
    var a = attDays(), n = 0, t = dayKey(), y = ydayKey();
    if (a.indexOf(t) === -1 && a.indexOf(y) === -1) return 0;
    var cur = a.indexOf(t) !== -1 ? t : y;
    while (a.indexOf(cur) !== -1) {
      n++;
      var d = new Date(Date.parse(cur + 'T00:00:00Z') - 86400000);
      cur = d.toISOString().slice(0, 10);
    }
    return n;
  }
  function doCheckin() {
    if (attGot()) return 0;
    var a = attDays(); a.push(dayKey());
    try { localStorage.setItem('pf-acad-att', JSON.stringify(a)); } catch (e) {}
    var s = streakRaw(), t = dayKey();
    var inc = s.d === t ? (s.n || 1) : (s.d === ydayKey() ? (s.n || 0) + 1 : 1);
    var nn = Math.max(inc, attStreak());
    if (s.d !== t || nn !== (s.n || 0)) {
      try { localStorage.setItem('pf-acad-streak', JSON.stringify({ d: t, n: nn })); } catch (e) {}
    }
    return attStep();
  }
  function attBtn(ar) {
    if (!attOn()) return '';
    if (attGot()) return '<p class="pf-att-done" id="pf-att-btn">✓ ' + escH(ar ? 'حضرت النهاردة' : 'Checked in today') + (attStreak() >= 2 ? ' · 🔥 ' + escH(streakTxt(attStreak(), ar)) : '') + '</p>';
    return '<button type="button" class="pf-card-btn pf-att-btn" id="pf-att-btn">🗓️ ' + escH(ar ? 'سجّل حضورك النهاردة' : 'Check in today') + ' <b>+' + n(attStep(), ar) + '</b></button>';
  }
  function dailyDone(tid) {
    var t = dayKey(), s = streakRaw();
    daysAdd(tid, t);
    var nn = s.d === t ? (s.n || 1) : (s.d === ydayKey() ? (s.n || 0) + 1 : 1);
    try { localStorage.setItem('pf-acad-streak', JSON.stringify({ d: t, n: nn })); } catch (e) {}
    return nn;
  }
  function escH(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function unlocked(tid, i) { return i === 0 || ckDone(tid, i - 1); }
  function visible(t) { return !(CFG && CFG.tracks && CFG.tracks[t.id] && CFG.tracks[t.id].visible === false); }
  function liveList(t) { var a = []; for (var i = 0; i < t.eps.length; i++) { var e = ep(t.id, i); if (!e.hidden && e.live) a.push(i); } return a; }

  var EXAM_OK = { cyber: 1, net: 1, py: 1, linux: 1, code: 1, git: 1, websec: 1, sql: 1, api: 1, ai: 1 };
  function examReady(tid) { var a = prog(tid); for (var i = 0; i < 10; i++) if (a.indexOf(i) === -1) return false; return true; }
  function examRow(tr, ar, esc) {
    var ok = !!EXAM_OK[tr.id] && examReady(tr.id);
    return '<div class="pf-ep pf-exam ' + (ok ? 'pf-ep-on' : 'pf-ep-lock') + '"' + (ok ? ' id="pf-exam-open" tabindex="0" role="button"' : ' aria-disabled="true"') + '><span class="pf-ep-n">🎓</span><span class="pf-ep-t">' + esc(ar ? 'الاختبار والشهادة' : 'Exam and certificate') + '</span><span class="pf-ep-s">' + esc(ok ? (ar ? 'ابدأ' : 'Start') : (ar ? '🔒 بعد الحلقات العشر' : '🔒 After all 10 episodes')) + '</span></div>';
  }
  var PG_OK = { py: 1 };
  function pgOn(tr) { return !!PG_OK[tr.id] && !(CFG && CFG.pg && CFG.pg[tr.id] === false); }
  function pgRow(tr, ar, esc) {
    if (!pgOn(tr)) return '';
    return '<div class="pf-ep pf-exam pf-ep-on" id="pf-pg-open" tabindex="0" role="button"><span class="pf-ep-n">🧪</span><span class="pf-ep-t">' + esc(ar ? 'الملعب: جرّب كود بايثون' : 'Playground: try Python code') + '</span><span class="pf-ep-s">' + esc(ar ? 'افتح' : 'Open') + '</span></div><div class="pf-pg-box" id="pf-pg-box" hidden></div>';
  }
  function openPg(ar, tid) {
    var box = document.getElementById('pf-pg-box'); if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false;
    var go = function () { if (!box.firstChild) window.pfPlay.mount(box, ar, tid); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    if (window.pfPlay) return go();
    box.textContent = ar ? 'لحظة...' : 'One moment...';
    var sc = document.createElement('script'); sc.src = 'playground.js?v=2026-12-27-311'; sc.onload = function () { box.textContent = ''; go(); }; sc.onerror = function () { box.textContent = ar ? 'مش قادرين نحمّل الملعب. جرّب تاني.' : 'Could not load the playground. Try again.'; };
    document.head.appendChild(sc);
  }
  // v227: بطاقة إنجاز (share card) — بتتحكم من لوحة التحكم (card.on)
  function cardOn() { try { var f = window.pfFeat ? window.pfFeat('card') : null; return !!(f && f.on === true); } catch (e) { return false; } }
  function cardBtn(tr, ar) {
    if (!cardOn()) return '';
    return '<button type="button" class="pf-card-btn" id="pf-card-btn">🏅 ' + escH(ar ? 'شارك إنجازك' : 'Share your progress') + '</button>';
  }
  function cardData(tr, ar) {
    var nm = ''; try { nm = (localStorage.getItem('pf-lbname') || '').trim(); } catch (e) {}
    var sl = streakLive();
    return {
      ar: ar, slug: tr.id, track: ar ? tr.ar : tr.en,
      points: ptsOf(tr.id), ptsLabel: ar ? 'نقطة' : 'points',
      streak: sl, streakText: sl >= 2 ? streakTxt(sl, ar) : '',
      name: nm || (ar ? 'مجهول' : 'Anonymous'), nameLabel: ar ? 'الاسم' : 'Name',
      url: 'ahmedsakr53.github.io'
    };
  }
  function openCard(tr, ar) {
    var go = function () { try { window.pfCard.open(cardData(tr, ar)); } catch (e) {} };
    if (window.pfCard) return go();
    var sc = document.createElement('script');
    sc.src = 'card.js?v=2026-12-27-311';
    sc.onload = go; sc.onerror = function () {};
    document.head.appendChild(sc);
  }
  function extraRows(tr, ar, esc) {
    var stRow = '<a class="pf-row-link pf-stats-link" href="#/stats">📊 <span>' + (ar ? 'إحصائياتي' : 'My stats') + '</span></a>';
    if (!EXAM_OK[tr.id]) return stRow;
    var cy = tr.id === 'cyber', rw = function (id, ic, t) { return '<div class="pf-ep pf-exam pf-ep-on" id="' + id + '" tabindex="0" role="button"><span class="pf-ep-n">' + ic + '</span><span class="pf-ep-t">' + esc(t) + '</span><span class="pf-ep-s">' + esc(ar ? 'افتح' : 'Open') + '</span></div>'; };
    var p = prog(tr.id).length, cert = null, o = {}; try { cert = JSON.parse(localStorage.getItem('pf-cert-' + tr.id) || 'null'); } catch (e) {}
    var B = [['🎬', ar ? '٥ حلقات' : '5 episodes', p >= 5], ['📚', ar ? 'خلّصت العشر' : 'All 10 episodes', p >= 10], ['🎓', ar ? 'نجحت في الاختبار' : 'Passed the exam', !!cert], ['⭐', ar ? 'نجحت من أول مرة' : 'Passed first try', !!cert && localStorage.getItem(cy ? 'pf-ex-first' : 'pf-ex-first-' + tr.id) === '1'], ['💯', ar ? 'درجة كاملة' : 'Perfect score', !!cert && cert.score >= 20]];
    if (cy) B.push(['⚡', ar ? 'سؤال الأسبوع' : 'Weekly question', !!localStorage.getItem('pf-wq-ok')]);
    var sl = streakLive();
    var dst = dailyGot(tr.id) ? (ar ? '✓ النهاردة' : '✓ Today') : sl >= 2 ? '🔥 ' + streakTxt(sl, ar) : (ar ? 'افتح' : 'Open');
    var dailyRow = '<div class="pf-ep pf-exam pf-ep-on" id="pf-daily-open" tabindex="0" role="button"><span class="pf-ep-n">⚡</span><span class="pf-ep-t">' + esc(ar ? 'سؤال اليوم' : 'Question of the day') + '</span><span class="pf-ep-s">' + esc(dst) + '</span></div>';
    var cardRow = cardOn() ? rw('pf-card-open', '🏅', ar ? 'شارك إنجازك' : 'Share your progress') : '';
    return dailyRow + rw('pf-board-open', '🏆', ar ? 'المتصدرين' : 'Leaderboard') + (cy ? rw('pf-weekly-open', '⚡', ar ? 'سؤال الأسبوع' : 'Question of the week') : '') +
      '<p class="pf-bdg-t">' + esc(ar ? '🎖️ إنجازاتك' : '🎖️ Your badges') + '</p><div class="pf-bdg">' + B.map(function (b) { return '<span class="' + (b[2] ? '' : 'off') + '">' + b[0] + ' ' + esc(b[1]) + '</span>'; }).join('') + '</div>';
  }
  function openExam(ar, kind, tid) {
    var box = document.getElementById('pf-exam-box'); if (!box) return;
    kind = kind || 'exam';
    if (!box.hidden && box.getAttribute('data-kind') === kind) { box.hidden = true; document.body.classList.remove('pf-q-open'); return; }
    box.setAttribute('data-kind', kind);
    box.hidden = false; document.body.classList.add('pf-q-open'); box.innerHTML = '<p class="pf-ex-p">' + (ar ? 'لحظة...' : 'One moment...') + '</p>';
    var go = function () { if (kind === 'board') window.pfExam.board(box, ar); else if (kind === 'weekly') window.pfExam.weekly(box, ar); else if (kind === 'daily') window.pfExam.daily(box, ar, tid); else window.pfExam.open(box, ar, tid); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    if (window.pfExam) return go();
    var sc = document.createElement('script'); sc.src = 'academy-exam.js?v=2026-12-27-311'; sc.onload = go; sc.onerror = function () { box.textContent = ar ? 'مش قادرين نحمّل الاختبار. جرّب تاني.' : 'Could not load the exam. Try again.'; };
    document.head.appendChild(sc);
  }

  function render(route, ar, h, cfg) {
    CFG = cfg || null;
    var esc = h.esc, icon = h.icon;
    var parts = route.split('/');
    var tr = parts[2] ? find(parts[2]) : null;
    if (tr && !visible(tr)) tr = null;
    if (!tr) {
      var list = TRACKS.filter(visible);
      var lastT = null; try { lastT = (JSON.parse(localStorage.getItem('pf-acad-last') || 'null') || {}).t; } catch (e) {}
      var rtr = lastT ? find(lastT) : null; if (rtr && !visible(rtr)) rtr = null;
      var resume = '';
      if (rtr) {
        var pr = prog(rtr.id), lr = liveList(rtr), nx = -1;
        for (var q = 0; q < lr.length; q++) { if (pr.indexOf(lr[q]) === -1 && unlocked(rtr.id, lr[q])) { nx = lr[q]; break; } }
        var doneAll = nx === -1 && pr.length >= 10;
        if (nx !== -1 || doneAll) resume = '<a class="pf-resume" href="#/academy/' + rtr.id + '">' +
          '<span class="pf-resume-k">' + esc(ar ? '▶ كمّل من حيث وقفت' : '▶ Pick up where you left off') + '</span>' +
          '<b>' + esc(ar ? rtr.ar : rtr.en) + '</b>' +
          '<span class="pf-resume-s">' + esc(doneAll ? (ar ? 'خلّصت الحلقات العشر — الاختبار مستنيك' : 'All 10 episodes done — the exam is waiting') : (ar ? 'الحلقة ' + n(nx + 1, ar) + ' جاهزة' : 'Episode ' + (nx + 1) + ' is ready')) + '</span></a>';
      }
      return h.pageHead('ACADEMY', ar ? 'صقر أكاديمي' : 'Sakr Academy') + resume +
        '<p class="pf-para">' + esc(ar ? 'عشرة مسارات مجانية، كل مسار ١٠ حلقات قصيرة بالصوت والصورة، وفي آخره اختبار وشهادة إتمام. نبدأ بمسار الأمن السيبراني، والباقي قريباً.' : 'Ten free tracks, each with 10 short video episodes, a final exam and a completion certificate. We start with the cybersecurity track, the rest are coming soon.') + '</p>' +
        '<div class="pf-acad-grid">' + list.map(function (t) {
          var c = liveList(t).length, p = prog(t.id).length;
          return '<a class="pf-acad-card pf-t-' + t.id + '" href="#/academy/' + t.id + '">' +
            '<span class="pf-acad-ico">' + icon(t.ico) + '</span>' +
            '<b>' + esc(ar ? t.ar : t.en) + '</b>' +
            '<small>' + esc(ar ? t.dAr : t.dEn) + '</small>' +
            '<span class="pf-acad-meta"><i>' + esc(n(10, ar) + (ar ? ' حلقات' : ' episodes')) + '</i>' +
            '<i class="' + (c ? 'pf-acad-on' : '') + '">' + esc(c ? (n(c, ar) + (ar ? ' متاح' : ' available')) : (ar ? 'قريباً' : 'Coming soon')) + '</i>' +
            (p ? '<i class="pf-acad-done">' + esc(ar ? 'خلّصت ' + n(p, ar) : p + ' done') + '</i>' : '') + '</span>' +
            (p ? '<span class="pf-acad-prog"><i style="width:' + Math.min(100, p * 10) + '%"></i></span>' : '') + '</a>';
        }).join('') + '</div>';
    }
    var lv = liveList(tr);
    var okL = lv.filter(function (j) { return unlocked(tr.id, j); });
    if (SEL_T !== tr.id) { SEL = -1; SEL_T = tr.id; }
    if (okL.indexOf(SEL) === -1) {
      var pn = -1, pp = prog(tr.id);
      for (var z = 0; z < okL.length; z++) { if (pp.indexOf(okL[z]) === -1) { pn = okL[z]; break; } }
      SEL = pn !== -1 ? pn : (okL.length ? okL[0] : (lv.length ? lv[0] : 0));
    }
    var rows = tr.eps.map(function (e, i) {
      var x = ep(tr.id, i);
      if (x.hidden) return '';
      var t = esc(ar ? e[0] : e[1]);
      var lk = x.live && !unlocked(tr.id, i), dn = prog(tr.id).indexOf(i) !== -1, need = x.live && !lk && !ckDone(tr.id, i);
      var st = esc(!x.live ? (ar ? 'قريباً' : 'Soon') : lk ? (ar ? '🔒 مقفولة' : '🔒 Locked') : need ? (ar ? '⭐ سؤال الحلقة' : '⭐ Question') : dn ? (ar ? '✓ تمت' : '✓ Done') : (ar ? 'متاح' : 'Available'));
      return '<li class="pf-ep' + (x.live && !lk ? ' pf-ep-on' : '') + (lk ? ' pf-ep-lock' : '') + (x.live && !lk && i === SEL ? ' pf-ep-sel' : '') + '"' + (x.live ? ' data-i="' + i + '"' + (lk ? ' aria-disabled="true"' : ' tabindex="0" role="button"') : '') + '><span class="pf-ep-n">' + n(i + 1, ar) + '</span>' +
        '<span class="pf-ep-t">' + t + (e[2] ? '<small class="pf-ep-d">' + esc(ar ? e[2] : e[3]) + '</small>' : '') + (lk ? '<small class="pf-ep-d pf-ep-lkd">🔒 ' + esc(ar ? 'جاوب سؤال الحلقة اللي فاتت الأول' : 'Answer the previous episode question first') + '</small>' : '') + '</span><span class="pf-ep-s">' + st + '</span></li>';
    }).join('');
    var player = lv.length
      ? '<div class="pf-player" id="pf-player"><button type="button" class="pf-player-btn" id="pf-player-btn" aria-label="' + esc(ar ? 'شغّل الحلقة' : 'Play episode') + '"><span class="pf-player-tri"></span></button>' +
        '<div class="pf-player-cap" id="pf-player-cap">' + esc((ar ? 'الحلقة ' + n(SEL + 1, ar) + ': ' : 'Episode ' + (SEL + 1) + ': ') + (ar ? tr.eps[SEL][0] : tr.eps[SEL][1])) + '</div></div>'
      : '<div class="pf-player pf-player-soon"><div class="pf-player-cap">' + esc(ar ? 'الحلقات قريباً، جاري التجهيز.' : 'Episodes coming soon.') + '</div></div>';
    return '<div class="pf-trk pf-t-' + tr.id + '"></div>'.slice(0, -6) + '<a class="pf-acad-back" href="#/academy"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg><span>' + esc(ar ? 'رجوع لكل المسارات' : 'Back to all tracks') + '</span></a>' +
      h.pageHead(n(10, ar) + (ar ? ' حلقات' : ' EPISODES'), ar ? tr.ar : tr.en) +
      '<p class="pf-para">' + esc(ar ? tr.dAr : tr.dEn) + '</p>' +
      '<p class="pf-ck-pts" id="pf-ck-pts">⭐ ' + esc(ar ? 'نقطك: ' : 'Your points: ') + n(ptsOf(tr.id), ar) + '</p>' + attBtn(ar) + cardBtn(tr, ar) + player + ckCard(tr, ar) +
      '<ol class="pf-eps">' + rows + '</ol>' +
      examRow(tr, ar, esc) + pgRow(tr, ar, esc) + extraRows(tr, ar, esc) + '<div class="pf-exam-box" id="pf-exam-box" hidden></div>' +
      '<p class="pf-acad-note">' + esc(ar ? 'كل حلقة بتتفتح بعد ما تجاوب سؤال الحلقة اللي قبلها (١٠ نقط لكل إجابة صح)، والاختبار بيتفتح بعد العشر حلقات.' : 'Each episode unlocks once you answer the previous episode question right (10 points per correct answer). The exam opens after all 10.') + '</p></div>';
  }

  function examUnlock() {
    var er = document.querySelector('.pf-exam.pf-ep-lock'); if (er) { er.classList.remove('pf-ep-lock'); er.classList.add('pf-ep-on'); er.removeAttribute('aria-disabled'); er.id = 'pf-exam-open'; er.setAttribute('tabindex', '0'); er.setAttribute('role', 'button'); var es = er.querySelector('.pf-ep-s'); if (es) es.textContent = ARL === false ? 'Start' : '\u0627\u0628\u062f\u0623'; er.addEventListener('click', function () { openExam(ARL !== false, 'exam', tr.id); }); }
  }
  function unlockNext(tr, i) {
    mark(tr.id, i);
    if (ckDone(tr.id, i)) {
      var cs = document.querySelector('.pf-ep[data-i="' + i + '"] .pf-ep-s'); if (cs && cs.textContent.indexOf('🔒') === -1) cs.textContent = ARL === false ? '\u2713 Done' : '\u2713 \u062a\u0645\u062a';
      openRow(tr.id, i + 1);
      if (EXAM_OK[tr.id] && examReady(tr.id)) examUnlock();
      return;
    }
    var cur = document.querySelector('.pf-ep[data-i="' + i + '"] .pf-ep-s'); if (cur && cur.textContent.indexOf('🔒') === -1) cur.textContent = (ARL === false ? '\u2713 Done' : '\u2713 \u062a\u0645\u062a');
    // v214: the next episode waits for this episode's checkpoint, so just re-render to show the question.
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  function track(tr, i, v) {
    var done = prog(tr.id).indexOf(i) !== -1; if (done) return;
    if (v) {
      var fin = function () { if (v.currentTime >= NEED || v.ended) { v.removeEventListener('timeupdate', fin); v.removeEventListener('ended', fin); unlockNext(tr, i); } };
      v.addEventListener('timeupdate', fin); v.addEventListener('ended', fin);
    } else { setTimeout(function () { unlockNext(tr, i); }, NEED * 1000); }
  }

  var lockT = null;
  function lockMsg(msg) {
    var t = document.getElementById('pf-lock-toast');
    if (!t) { t = document.createElement('div'); t.id = 'pf-lock-toast'; t.className = 'pf-lock-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(lockT);
    lockT = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }
  function ckCard(tr, ar) {
    var x = ep(tr.id, SEL);
    if (!x.live || !unlocked(tr.id, SEL) || ckDone(tr.id, SEL)) return '';
    return '<div class="pf-ck" id="pf-ck" data-i="' + SEL + '"><p class="pf-ck-h">⭐ ' + escH(ar ? 'سؤال الحلقة ' + n(SEL + 1, ar) : 'Episode ' + (SEL + 1) + ' question') + '</p><p class="pf-ck-f">' + escH(ar ? 'لحظة...' : 'One moment...') + '</p></div>';
  }
  function paintCk(box, data, tid, i, ar) {
    var q = data.qs[0]; if (!q) return;
    box.innerHTML = '<p class="pf-ck-h">⭐ ' + escH(ar ? 'سؤال الحلقة ' + n(i + 1, ar) : 'Episode ' + (i + 1) + ' question') + ' <span class="pf-ck-pt">+' + n(10, ar) + '</span></p>' +
      '<p class="pf-ck-q">' + escH(q.q) + '</p>' +
      '<div class="pf-ck-o" role="group" aria-label="' + escH(ar ? 'اختر إجابة' : 'Choose an answer') + '">' + q.o.map(function (o, k) { return '<button type="button" class="pf-ck-b" data-k="' + k + '">' + escH(o) + '</button>'; }).join('') + '</div>' +
      '<p class="pf-ck-f" id="pf-ck-f" role="status"></p>';
    box.querySelectorAll('.pf-ck-b').forEach(function (b) { b.addEventListener('click', function () { answerCk(box, data, tid, i, ar, +b.getAttribute('data-k')); }); });
  }
  function answerCk(box, data, tid, i, ar, k) {
    if (box.getAttribute('data-busy') === '1') return;
    box.setAttribute('data-busy', '1');
    var bs = box.querySelectorAll('.pf-ck-b'), f = document.getElementById('pf-ck-f');
    bs.forEach(function (b) { b.disabled = true; });
    fetch(API + '/academy/ep/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: data.token, i: 0, a: k, p: ptokGet(tid) }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        box.removeAttribute('data-busy');
        if (!r || !r.ok) { bs.forEach(function (b) { b.disabled = false; }); if (f) f.textContent = ar ? 'حصلت مشكلة، جرّب تاني.' : 'Something went wrong, try again.'; return; }
        if (r.right) {
          var arr = ckGet(tid); if (arr.indexOf(i) === -1) arr.push(i); ckSet(tid, arr);
          if (r.ptok) { try { localStorage.setItem('pf-acad-ptok-' + tid, r.ptok); } catch (e) {} }
          box.className = 'pf-ck ok';
          box.innerHTML = '<p class="pf-ck-h">✓ ' + escH(ar ? 'صح! خدت ' + n(10, ar) + ' نقط' : 'Correct! 10 points') + '</p>' +
            (r.expl ? '<p class="pf-ck-f">' + escH(r.expl) + '</p>' : '') +
            '<p class="pf-ck-n">' + escH(ar ? 'الحلقة اللي بعدها اتفتحت.' : 'The next episode is unlocked.') + '</p>';
          openRow(tid, i + 1);
          refreshPts(tid, ar);
        } else {
          bs.forEach(function (b, k2) { b.disabled = false; b.classList.remove('bad'); if (k2 === r.correct) b.classList.add('ok'); if (k2 === k) b.classList.add('bad'); });
          if (f) {
            f.innerHTML = escH(ar ? 'مش صح. الإجابة الصح: ' : 'Not quite. Correct answer: ') + '<b>' + escH(data.qs[0].o[r.correct]) + '</b>' +
              (r.expl ? '<br><span class="pf-ck-w">' + escH(r.expl) + '</span>' : '') +
              '<br><button type="button" class="pf-ck-again" id="pf-ck-again">' + escH(ar ? 'جرّب تاني' : 'Try again') + '</button>';
            var ag = document.getElementById('pf-ck-again');
            if (ag) ag.addEventListener('click', function () { paintCk(box, data, tid, i, ar); });
          }
        }
      })
      .catch(function () { box.removeAttribute('data-busy'); bs.forEach(function (b) { b.disabled = false; }); if (f) f.textContent = ar ? 'مشكلة في الاتصال، جرّب تاني.' : 'Connection problem, try again.'; });
  }
  function loadCk(tid, i, ar) {
    var box = document.getElementById('pf-ck'); if (!box) return;
    var key = tid + '-' + i;
    if (CK[key]) { paintCk(box, CK[key], tid, i, ar); return; }
    fetch(API + '/academy/ep/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: tid, i: i + 1 }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r || !r.ok || !r.qs || !r.qs.length) throw 0; CK[key] = r; paintCk(box, r, tid, i, ar); })
      .catch(function () { box.innerHTML = '<p class="pf-ck-h">⭐ ' + escH(ar ? 'سؤال الحلقة' : 'Episode question') + '</p><p class="pf-ck-f">' + escH(ar ? 'مش قادرين نحمّل السؤال دلوقتي. جرّب تحديث الصفحة.' : 'Could not load the question right now. Try refreshing.') + '</p>'; });
  }
  function refreshPts(tid, ar) {
    var e = document.getElementById('pf-ck-pts');
    if (e) e.textContent = '⭐ ' + (ar ? 'نقطك: ' + n(ptsOf(tid), ar) : 'Your points: ' + ptsOf(tid));
  }
  function openRow(tid, j) {
    var nx = document.querySelector('.pf-ep[data-i="' + j + '"]');
    if (!nx || !nx.classList.contains('pf-ep-lock')) return;
    nx.classList.remove('pf-ep-lock'); nx.classList.add('pf-ep-on');
    nx.removeAttribute('aria-disabled'); nx.setAttribute('tabindex', '0'); nx.setAttribute('role', 'button');
    var st = nx.querySelector('.pf-ep-s'); if (st) st.textContent = ARL === false ? 'Available' : '\u0645\u062a\u0627\u062d';
    var d = nx.querySelector('.pf-ep-lkd'); if (d && d.parentNode) d.parentNode.removeChild(d);
    nx.addEventListener('click', function () { SEL = j; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  }
  function wire(ar, route, rerender) {
    ARL = !!ar;
    var parts = route.split('/'), tr = parts[2] ? find(parts[2]) : null;
    if (!tr) return;
    var b = document.getElementById('pf-player-btn'), box = document.getElementById('pf-player');
    if (b && box) b.addEventListener('click', function () {
      var x = ep(tr.id, SEL);
      if (x.yt) { box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x.yt) + '?autoplay=1&rel=0" title="Episode" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>'; track(tr, SEL, null); }
      else if (x.mp4) { box.style.cssText = 'aspect-ratio:9/16;max-height:78vh;width:min(100%,400px);margin:14px auto'; box.innerHTML = '<video src="' + x.mp4.replace(/"/g, '') + '" controls autoplay playsinline preload="none"></video>'; track(tr, SEL, box.querySelector('video')); }
    });
    var po = document.getElementById('pf-pg-open');
    if (po) { po.addEventListener('click', function () { openPg(ar, tr.id); }); po.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPg(ar, tr.id); } }); }
    var eo = document.getElementById('pf-exam-open');
    [['pf-board-open', 'board'], ['pf-weekly-open', 'weekly'], ['pf-daily-open', 'daily']].forEach(function (x) { var e = document.getElementById(x[0]); if (e) { e.addEventListener('click', function () { openExam(ar, x[1]); }); e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openExam(ar, x[1]); } }); } });
    var ab = document.getElementById('pf-att-btn');
    if (ab && ab.tagName === 'BUTTON') ab.addEventListener('click', function () {
      var gained = doCheckin();
      if (!gained) return;
      var p = document.getElementById('pf-ck-pts');
      if (p) p.textContent = (ar ? '⭐ نقطك: ' : 'Your points: ') + n(ptsOf(tr.id), ar);
      var box = ab.parentNode;
      var tmp = document.createElement('div');
      tmp.innerHTML = attBtn(ar);
      box.replaceChild(tmp.firstChild, ab);
    });
    var cb = document.getElementById('pf-card-btn');
    if (cb) cb.addEventListener('click', function () { openCard(tr, ar); });
    var cr = document.getElementById('pf-card-open');
    if (cr) { cr.addEventListener('click', function () { openCard(tr, ar); }); cr.addEventListener('keydown', function (k) { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); openCard(tr, ar); } }); }
    if (eo) { eo.addEventListener('click', function () { openExam(ar, 'exam', tr.id); }); eo.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openExam(ar, 'exam', tr.id); } }); }
    document.querySelectorAll('.pf-ep.pf-ep-lock').forEach(function (li) {
      li.addEventListener('click', function () {
        lockMsg(li.classList.contains('pf-exam')
          ? (ar ? '\u0644\u0627\u0632\u0645 \u062a\u0634\u0627\u0647\u062f \u0627\u0644\u062d\u0644\u0642\u0627\u062a \u0627\u0644\u0639\u0634\u0631 \u0627\u0644\u0623\u0648\u0644 \u0639\u0634\u0627\u0646 \u064a\u0641\u062a\u062d \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631.' : 'Watch all 10 episodes first to unlock the exam.')
          : (ar ? '\u062c\u0627\u0648\u0628 \u0633\u0624\u0627\u0644 \u0627\u0644\u062d\u0644\u0642\u0629 \u0627\u0644\u0644\u064a \u0641\u0627\u062a\u062a \u0627\u0644\u0623\u0648\u0644 \u0639\u0634\u0627\u0646 \u062a\u0641\u062a\u062d \u0627\u0644\u062d\u0644\u0642\u0629 \u062f\u064a.' : 'Answer the previous episode question first to unlock this one.'));
      });
    });
    document.querySelectorAll('.pf-ep[data-i]:not(.pf-ep-lock)').forEach(function (li) {
      function pick() { SEL = +li.dataset.i; rerender(); }
      li.addEventListener('click', pick);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    if (document.getElementById('pf-ck')) loadCk(tr.id, SEL, ar);
    try {
      if (sessionStorage.getItem('pf-open-daily') === tr.id) { sessionStorage.removeItem('pf-open-daily'); openExam(ar, 'daily', tr.id); }
    } catch (e) {}
  }
  function latest(cfg) {
    var save = CFG; if (cfg) CFG = cfg;
    var out = [];
    TRACKS.forEach(function (t) {
      if (!visible(t)) return;
      var lv = liveList(t); if (!lv.length) return;
      var last = lv[lv.length - 1], p = prog(t.id);
      out.push({ id: t.id, ar: t.ar, en: t.en, live: lv.length, done: p.length, lastAr: t.eps[last][0], lastEn: t.eps[last][1] });
    });
    CFG = save;
    return out.reverse();
  }

  /* v239: صفحة «إحصائياتي» — كلها من الجهاز، مفيش سيرفر */
  function misGet(tid) { try { return parseInt(localStorage.getItem('pf-acad-mis-' + tid) || '0', 10) || 0; } catch (e) { return 0; } }
  function stats(host, ar) {
    if (!host) return;
    var arNum = function (x) { return n(x, ar); };
    var rows = [], total = 0, done = 0, weak = null, weakN = 0;
    for (var i = 0; i < TRACKS.length; i++) {
      var t = TRACKS[i], p = prog(t.id).length, pts = ptsOf(t.id), mis = misGet(t.id);
      total += pts; done += p;
      if (mis > weakN) { weakN = mis; weak = t; }
      rows.push({ t: t, p: p, pts: pts, mis: mis });
    }
    rows.sort(function (a, b) { return b.pts - a.pts; });
    var st = streakLive();
    var bar = function (n, of) {
      var w = Math.round((n / of) * 100);
      return '<div class="st-bar"><i style="width:' + w + '%"></i></div>';
    };
    var h = '<div class="st-wrap">' +
      '<div class="st-top">' +
      '<div class="st-kpi"><b>' + arNum(total) + '</b><span>' + (ar ? 'إجمالي النقط' : 'Total points') + '</span></div>' +
      '<div class="st-kpi"><b>' + arNum(st) + '</b><span>' + (ar ? 'ستريك الأيام' : 'Day streak') + '</span></div>' +
      '<div class="st-kpi"><b>' + arNum(done) + '</b><span>' + (ar ? 'حلقة خلصتها' : 'Episodes done') + '</span></div>' +
      '</div>' +
      '<h3 class="st-h">' + (ar ? 'المسارات' : 'Tracks') + '</h3>' +
      rows.map(function (r) {
        return '<div class="st-row"><div class="st-rh"><b>' + escH(ar ? r.t.ar : r.t.en) + '</b><span class="st-frac">' + arNum(r.p) + ' / ' + arNum(10) + '</span></div>' +
          bar(r.p, 10) + '<div class="st-rm"><span class="st-frac">' + arNum(r.pts) + '</span> ' + (ar ? 'نقطة' : 'pts') +
          (r.mis ? '<span class="st-mis"><span class="st-frac">' + arNum(r.mis) + '</span> ' + (ar ? 'غلطة' : 'wrong') + '</span>' : '') + '</div></div>';
      }).join('') +
      '<h3 class="st-h">' + (ar ? 'أضعف مسار' : 'Weakest track') + '</h3>' +
      (weak ? '<div class="st-weak"><b>' + escH(ar ? weak.ar : weak.en) + '</b><span>' + arNum(weakN) + ' ' + (ar ? 'إجابة غلط' : 'wrong answers') + '</span></div>'
            : '<p class="st-note">' + (ar ? 'لسه مفيش بيانات كفاية. جاوب أسئلة الحلقات وهتلاقي هنا أضعف مسار عندك.' : 'Not enough data yet. Answer episode questions and your weakest track shows up here.') + '</p>') +
      '<p class="st-note">' + (ar ? 'كل ده محفوظ على جهازك بس، ومفيش تتبع لسلوكك.' : 'All of this stays on your device. No behaviour tracking.') + '</p>' +
      '</div>';
    host.innerHTML = h;
  }

  window.pfAcademy = { render: render, wire: wire, tracks: TRACKS, latest: latest, dailyDone: dailyDone, stats: stats };
})();
