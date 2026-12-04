export const SAMPLE_DECK_META = {
  id: 'deck-sample-academic',
  name: 'Từ vựng Học thuật & TOEIC/IELTS Mẫu',
  description: 'Bộ 10 từ vựng học thuật chuẩn kèm đầy đủ der., collocations và ví dụ sách để trải nghiệm ngay.',
  source: 'Sample Academic Pack',
};

export const sampleVocab = [
  {
    id: 'vocab-001',
    word: 'prohibit',
    phonetic: '/prəˈhɪb.ɪt/',
    partOfSpeech: 'v.',
    meaning: 'cấm, ngăn cấm (theo luật hoặc quy định)',
    acceptedViMeanings: ['cấm', 'ngăn cấm', 'cấm đoán', 'không cho phép'],
    derivatives: [
      {
        word: 'prohibition',
        partOfSpeech: 'n.',
        meaning: 'sự ngăn cấm, lệnh cấm',
      },
      {
        word: 'prohibitive',
        partOfSpeech: 'adj.',
        meaning: 'mang tính cấm đoán; (giá cả) quá đắt đỏ',
      },
      {
        word: 'prohibitively',
        partOfSpeech: 'adv.',
        meaning: 'một cách quá đắt đỏ, đến mức không thể mua được',
      },
    ],
    collocations: [
      {
        phrase: 'prohibit sb from doing sth',
        meaning: 'cấm ai đó làm việc gì',
      },
      {
        phrase: 'strictly prohibit',
        meaning: 'nghiêm cấm',
      },
      {
        phrase: 'prohibit smoking / parking',
        meaning: 'cấm hút thuốc / cấm đỗ xe',
      },
    ],
    examples: [
      {
        en: 'The law strictly prohibits smoking in public buildings.',
        vi: 'Luật pháp nghiêm cấm hút thuốc trong các tòa nhà công cộng.',
        source: 'Trang 42 - Unit 3',
      },
      {
        en: 'High prices prohibit many families from buying a house.',
        vi: 'Giá cả cao ngăn cản nhiều gia đình mua nhà.',
        source: 'Trang 42 - Unit 3',
      },
    ],
    synonyms: ['forbid', 'ban', 'bar'],
    antonyms: ['allow', 'permit', 'authorize'],
    note: 'Cấu trúc: prohibit + O + from + V-ing (khác với forbid có thể dùng forbid O to V).',
    frequency: 3,
    status: 'learning',
  },
  {
    id: 'vocab-002',
    word: 'comply',
    phonetic: '/kəmˈplaɪ/',
    partOfSpeech: 'v.',
    meaning: 'tuân thủ, tuân theo (quy định, luật lệ)',
    acceptedViMeanings: ['tuân thủ', 'tuân theo', 'chấp hành', 'làm theo'],
    derivatives: [
      {
        word: 'compliance',
        partOfSpeech: 'n.',
        meaning: 'sự tuân thủ, sự phục tùng',
      },
      {
        word: 'compliant',
        partOfSpeech: 'adj.',
        meaning: 'tuân thủ, dễ bảo, hợp chuẩn',
      },
    ],
    collocations: [
      {
        phrase: 'comply with regulations / rules',
        meaning: 'tuân thủ các quy định / quy tắc',
      },
      {
        phrase: 'in compliance with',
        meaning: 'tuân theo, phù hợp với',
      },
    ],
    examples: [
      {
        en: 'All staff members must comply with the new safety regulations.',
        vi: 'Tất cả nhân viên phải tuân thủ các quy định an toàn mới.',
        source: 'Trang 44 - Unit 3',
      },
      {
        en: 'Failure to comply with the policy may result in disciplinary action.',
        vi: 'Việc không tuân thủ chính sách có thể dẫn đến hình thức kỷ luật.',
        source: 'Trang 44 - Unit 3',
      },
    ],
    synonyms: ['obey', 'observe', 'adhere to'],
    antonyms: ['violate', 'disobey', 'defy'],
    note: 'comply là nội động từ nên luôn đi kèm giới từ with.',
    frequency: 3,
    status: 'unlearned',
  },
  {
    id: 'vocab-003',
    word: 'authorize',
    phonetic: '/ˈɔː.θə.raɪz/',
    partOfSpeech: 'v.',
    meaning: 'ủy quyền, cấp phép, cho phép chính thức',
    acceptedViMeanings: ['ủy quyền', 'cho phép', 'cấp phép', 'phê duyệt'],
    derivatives: [
      {
        word: 'authorization',
        partOfSpeech: 'n.',
        meaning: 'sự ủy quyền, giấy phép',
      },
      {
        word: 'authorized',
        partOfSpeech: 'adj.',
        meaning: 'được ủy quyền, hợp lệ',
      },
      {
        word: 'authority',
        partOfSpeech: 'n.',
        meaning: 'thẩm quyền, nhà chức trách',
      },
    ],
    collocations: [
      {
        phrase: 'authorized personnel only',
        meaning: 'chỉ nhân viên được ủy quyền',
      },
      {
        phrase: 'authorize payment / a transaction',
        meaning: 'phê duyệt thanh toán / giao dịch',
      },
    ],
    examples: [
      {
        en: 'Allocations of research funds must be authorized by senior management.',
        vi: 'Việc phân bổ kinh phí nghiên cứu phải được ban quản lý cấp cao phê duyệt.',
        source: 'Trang 48 - Unit 3',
      },
    ],
    synonyms: ['empower', 'sanction', 'approve'],
    antonyms: ['prohibit', 'forbid', 'revoke'],
    note: 'Hay gặp cặp trái nghĩa authorized (được phép) và unauthorized (trái phép).',
    frequency: 2,
    status: 'unlearned',
  },
  {
    id: 'vocab-004',
    word: 'implement',
    phonetic: '/ˈɪm.plɪ.ment/',
    partOfSpeech: 'v.',
    meaning: 'triển khai, thực hiện, thi hành (kế hoạch, chính sách)',
    acceptedViMeanings: ['triển khai', 'thực hiện', 'thi hành', 'áp dụng'],
    derivatives: [
      {
        word: 'implementation',
        partOfSpeech: 'n.',
        meaning: 'sự triển khai, sự thực thi',
      },
    ],
    collocations: [
      {
        phrase: 'implement a policy / strategy',
        meaning: 'triển khai một chính sách / chiến lược',
      },
      {
        phrase: 'fully implement',
        meaning: 'thực hiện đầy đủ, toàn diện',
      },
    ],
    examples: [
      {
        en: 'The company plans to implement a flexible working schedule next quarter.',
        vi: 'Công ty dự kiến triển khai lịch làm việc linh hoạt vào quý tới.',
        source: 'Trang 56 - Unit 4',
      },
    ],
    synonyms: ['execute', 'enforce', 'carry out'],
    antonyms: ['abandon', 'cancel', 'suspend'],
    note: 'Khi là danh từ (/ˈɪm.plɪ.mənt/), implement có nghĩa là công cụ, dụng cụ.',
    frequency: 3,
    status: 'learning',
  },
  {
    id: 'vocab-005',
    word: 'allocate',
    phonetic: '/ˈæl.ə.keɪt/',
    partOfSpeech: 'v.',
    meaning: 'phân bổ, chỉ định (nguồn lực, ngân sách, thời gian)',
    acceptedViMeanings: ['phân bổ', 'cấp phát', 'chỉ định', 'chia phần'],
    derivatives: [
      {
        word: 'allocation',
        partOfSpeech: 'n.',
        meaning: 'sự phân bổ, khoản được cấp',
      },
    ],
    collocations: [
      {
        phrase: 'allocate funds / resources to sth',
        meaning: 'phân bổ kinh phí / nguồn lực cho việc gì',
      },
      {
        phrase: 'budget allocation',
        meaning: 'phân bổ ngân sách',
      },
    ],
    examples: [
      {
        en: 'The committee allocated $50,000 to upgrade the laboratory equipment.',
        vi: 'Ủy ban đã phân bổ 50.000 đô la để nâng cấp thiết bị phòng thí nghiệm.',
        source: 'Trang 63 - Unit 5',
      },
    ],
    synonyms: ['distribute', 'allot', 'assign'],
    antonyms: ['withhold', 'hoard'],
    note: 'Thường đi với giới từ to hoặc for: allocate A to/for B.',
    frequency: 2,
    status: 'unlearned',
  },
  {
    id: 'vocab-006',
    word: 'feasible',
    phonetic: '/ˈfiː.zə.bəl/',
    partOfSpeech: 'adj.',
    meaning: 'khả thi, có thể thực hiện được',
    acceptedViMeanings: ['khả thi', 'có thể thực hiện được', 'hợp lý'],
    derivatives: [
      {
        word: 'feasibility',
        partOfSpeech: 'n.',
        meaning: 'tính khả thi',
      },
      {
        word: 'feasibly',
        partOfSpeech: 'adv.',
        meaning: 'một cách khả thi',
      },
    ],
    collocations: [
      {
        phrase: 'economically feasible',
        meaning: 'khả thi về mặt kinh tế',
      },
      {
        phrase: 'feasibility study',
        meaning: 'nghiên cứu tính khả thi',
      },
    ],
    examples: [
      {
        en: 'Engineers confirmed that building a solar plant on the coast is technically feasible.',
        vi: 'Các kỹ sư xác nhận việc xây dựng nhà máy điện mặt trời ven biển là khả thi về mặt kỹ thuật.',
        source: 'Trang 71 - Unit 6',
      },
    ],
    synonyms: ['viable', 'practical', 'workable'],
    antonyms: ['infeasible', 'impractical', 'unworkable'],
    note: 'Rất thường gặp trong cụm feasibility study (báo cáo nghiên cứu khả thi).',
    frequency: 2,
    status: 'unlearned',
  },
  {
    id: 'vocab-007',
    word: 'mitigate',
    phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
    partOfSpeech: 'v.',
    meaning: 'làm dịu bớt, giảm nhẹ (rủi ro, tác hại)',
    acceptedViMeanings: ['giảm nhẹ', 'làm dịu', 'giảm thiểu', 'xoa dịu'],
    derivatives: [
      {
        word: 'mitigation',
        partOfSpeech: 'n.',
        meaning: 'sự giảm nhẹ, sự làm dịu',
      },
      {
        word: 'mitigating',
        partOfSpeech: 'adj.',
        meaning: 'có tính giảm nhẹ (tình tiết)',
      },
    ],
    collocations: [
      {
        phrase: 'mitigate risks / impacts',
        meaning: 'giảm thiểu rủi ro / tác động',
      },
      {
        phrase: 'mitigating circumstances',
        meaning: 'tình tiết giảm nhẹ',
      },
    ],
    examples: [
      {
        en: 'Diversifying suppliers helps mitigate the risk of supply chain disruptions.',
        vi: 'Đa dạng hóa nhà cung cấp giúp giảm thiểu rủi ro gián đoạn chuỗi cung ứng.',
        source: 'Trang 85 - Unit 7',
      },
    ],
    synonyms: ['alleviate', 'lessen', 'reduce'],
    antonyms: ['aggravate', 'intensify', 'worsen'],
    note: 'Thường đi với tân ngữ tiêu cực như risk, damage, impact, effects.',
    frequency: 2,
    status: 'unlearned',
  },
  {
    id: 'vocab-008',
    word: 'scrutinize',
    phonetic: '/ˈskruː.tɪ.naɪz/',
    partOfSpeech: 'v.',
    meaning: 'xem xét kỹ lưỡng, kiểm tra cẩn thận',
    acceptedViMeanings: ['xem xét kỹ lưỡng', 'kiểm tra kỹ', 'soi xét', 'thẩm tra'],
    derivatives: [
      {
        word: 'scrutiny',
        partOfSpeech: 'n.',
        meaning: 'sự xem xét kỹ lưỡng, sự giám sát chặt chẽ',
      },
    ],
    collocations: [
      {
        phrase: 'under close scrutiny',
        meaning: 'dưới sự giám sát chặt chẽ',
      },
      {
        phrase: 'scrutinize financial records',
        meaning: 'kiểm tra kỹ hồ sơ tài chính',
      },
    ],
    examples: [
      {
        en: 'Auditors will scrutinize every expense report submitted this year.',
        vi: 'Kiểm toán viên sẽ kiểm tra kỹ lưỡng mọi báo cáo chi phí nộp trong năm nay.',
        source: 'Trang 98 - Unit 8',
      },
    ],
    synonyms: ['examine', 'inspect', 'audit'],
    antonyms: ['overlook', 'skim', 'neglect'],
    note: 'Danh từ scrutiny không đếm được, hay đi trong cụm under public/close scrutiny.',
    frequency: 2,
    status: 'unlearned',
  },
  {
    id: 'vocab-009',
    word: 'reimburse',
    phonetic: '/ˌriː.ɪmˈbɜːrs/',
    partOfSpeech: 'v.',
    meaning: 'hoàn trả lại tiền, bồi hoàn chi phí',
    acceptedViMeanings: ['hoàn trả', 'bồi hoàn', 'hoàn tiền', 'trả lại tiền'],
    derivatives: [
      {
        word: 'reimbursement',
        partOfSpeech: 'n.',
        meaning: 'sự hoàn trả, khoản tiền bồi hoàn',
      },
    ],
    collocations: [
      {
        phrase: 'reimburse sb for sth',
        meaning: 'hoàn tiền cho ai về khoản gì',
      },
      {
        phrase: 'travel expense reimbursement',
        meaning: 'hoàn trả chi phí công tác',
      },
    ],
    examples: [
      {
        en: 'The company will reimburse employees for all approved travel expenses.',
        vi: 'Công ty sẽ hoàn trả cho nhân viên mọi chi phí đi lại đã được phê duyệt.',
        source: 'Trang 112 - Unit 9',
      },
    ],
    synonyms: ['refund', 'compensate', 'repay'],
    antonyms: ['charge', 'deduct'],
    note: 'Cấu trúc chuẩn: reimburse + người + for + chi phí.',
    frequency: 3,
    status: 'unlearned',
  },
  {
    id: 'vocab-010',
    word: 'subsidize',
    phonetic: '/ˈsʌb.sɪ.daɪz/',
    partOfSpeech: 'v.',
    meaning: 'trợ cấp, trợ giá, tài trợ một phần',
    acceptedViMeanings: ['trợ cấp', 'trợ giá', 'tài trợ', 'bao cấp'],
    derivatives: [
      {
        word: 'subsidy',
        partOfSpeech: 'n.',
        meaning: 'tiền trợ cấp, khoản trợ giá',
      },
      {
        word: 'subsidiary',
        partOfSpeech: 'n.',
        meaning: 'công ty con; (adj.) phụ trợ',
      },
    ],
    collocations: [
      {
        phrase: 'government-subsidized housing',
        meaning: 'nhà ở được chính phủ trợ giá',
      },
      {
        phrase: 'subsidize public transport',
        meaning: 'trợ giá giao thông công cộng',
      },
    ],
    examples: [
      {
        en: 'The city council voted to subsidize public transit passes for students.',
        vi: 'Hội đồng thành phố đã bỏ phiếu trợ giá vé phương tiện công cộng cho sinh viên.',
        source: 'Trang 120 - Unit 10',
      },
    ],
    synonyms: ['fund', 'sponsor', 'underwrite'],
    antonyms: ['tax', 'defund'],
    note: 'Phân biệt subsidy (tiền trợ cấp) và subsidiary (công ty con).',
    frequency: 2,
    status: 'mastered',
  },
];
