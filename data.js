const DEFAULT_PLATFORMS = [
  'Gemini (Nano Banana)',
  'Leonardo.ai',
  'Midjourney',
  'LiblibAI',
  'Civitai',
  'Stable Diffusion'
];

// 預設第一筆符咒學筆記（依妳上傳的 Leonardo.ai 截圖建立）
const DEFAULT_NOTES = [
  {
    id: 'demo-leo-80s',
    img: '',
    platform: 'Leonardo.ai',
    model: 'Leonardo Anime XL',
    prompt: 'Japanese retro anime style pop chic style 80s and 90s manga intense in soirée chic and Porsche',
    negative: 'Portrait',
    seed: '4602408510',
    size: '888 × 888px',
    tags: '80s, 復古日漫, 跑車, 粉紅外套'
  }
];

// 分類詞庫（已整理自妳的 docx 與字典；img 欄位可之後慢慢貼外部圖片網址）
const PROMPT_ITEMS = [
  // 繪畫風格
  { cat: '繪畫風格', zh: '厚塗法', en: 'Impasto Technique', img: '' },
  { cat: '繪畫風格', zh: '刮蝕法', en: 'Sgraffito', img: '' },
  { cat: '繪畫風格', zh: '點彩法', en: 'Pointillism', img: '' },
  { cat: '繪畫風格', zh: '明暗對比法', en: 'Chiaroscuro', img: '' },
  { cat: '繪畫風格', zh: '煙霧柔化', en: 'Sfumato', img: '' },
  { cat: '繪畫風格', zh: '立體主義', en: 'Cubism', img: '' },
  { cat: '繪畫風格', zh: '野獸派', en: 'Fauvism', img: '' },
  { cat: '繪畫風格', zh: '超現實主義', en: 'Surrealism', img: '' },
  { cat: '繪畫風格', zh: '照片寫實主義', en: 'Photorealism', img: '' },
  { cat: '繪畫風格', zh: '波普藝術', en: 'Pop Art', img: '' },
  { cat: '繪畫風格', zh: '水彩擴散', en: 'Wash', img: '' },
  { cat: '繪畫風格', zh: '濕拓擴散', en: 'Wet-on-Wet', img: '' },

  // 照明效果
  { cat: '照明效果', zh: '背光', en: 'Backlight', img: '' },
  { cat: '照明效果', zh: '黃金時刻光線', en: 'Golden hour light', img: '' },
  { cat: '照明效果', zh: '輪廓光', en: 'Rim light', img: '' },
  { cat: '照明效果', zh: '體積光', en: 'Volumetric Lighting', img: '' },
  { cat: '照明效果', zh: '自然光', en: 'Natural Lighting', img: '' },
  { cat: '照明效果', zh: '柔光', en: 'Soft Lighting', img: '' },
  { cat: '照明效果', zh: '電影感高對比', en: 'Dramatic contrast', img: '' },

  // 攝影與構圖
  { cat: '攝影與構圖', zh: '荷蘭角度', en: 'Dutch Angle', img: '' },
  { cat: '攝影與構圖', zh: '鳥瞰視角', en: "Bird's Eye View", img: '' },
  { cat: '攝影與構圖', zh: '低角度仰拍', en: 'Low Angle', img: '' },
  { cat: '攝影與構圖', zh: '背景虛化', en: 'Bokeh', img: '' },
  { cat: '攝影與構圖', zh: '微距攝影', en: 'Macro Photography', img: '' },
  { cat: '攝影與構圖', zh: '三分法', en: 'Rule of Thirds', img: '' },
  { cat: '攝影與構圖', zh: '廣角鏡', en: 'Wide-angle Lens', img: '' },
  { cat: '攝影與構圖', zh: '魚眼鏡', en: 'Fisheye Lens', img: '' },
  { cat: '攝影與構圖', zh: '剪影效果', en: 'Silhouette', img: '' },

  // 人物姿勢
  { cat: '人物姿勢', zh: '雙手抱胸', en: 'cross arms', img: '' },
  { cat: '人物姿勢', zh: '身體前傾', en: 'lean forward', img: '' },
  { cat: '人物姿勢', zh: '轉身回眸', en: 'Looking over the shoulder', img: '' },
  { cat: '人物姿勢', zh: 'S曲線姿勢', en: 'S-curve pose', img: '' },
  { cat: '人物姿勢', zh: '手放腰間', en: 'Hand-on-hip pose', img: '' },
  { cat: '人物姿勢', zh: '靠牆', en: 'Leaning against a wall', img: '' },
  { cat: '人物姿勢', zh: '撩頭髮', en: 'Hand through hair', img: '' },

  // 表情與面貌
  { cat: '表情與面貌', zh: '甜美微笑', en: 'Sweet Smile', img: '' },
  { cat: '表情與面貌', zh: '可愛眨眼', en: 'Cute Wink', img: '' },
  { cat: '表情與面貌', zh: '燦爛的笑容', en: 'Radiant Grin', img: '' },
  { cat: '表情與面貌', zh: '害羞腮紅', en: 'Shy Blush', img: '' },
  { cat: '表情與面貌', zh: '神秘微笑', en: 'Enigmatic Smile', img: '' },
  { cat: '表情與面貌', zh: '冷漠凝視', en: 'Stoic Stare', img: '' },

  // 材質與紋理
  { cat: '材質與紋理', zh: '樹脂', en: 'Resin', img: '' },
  { cat: '材質與紋理', zh: '水晶', en: 'Crystal', img: '' },
  { cat: '材質與紋理', zh: '天鵝絨', en: 'Velvet', img: '' },
  { cat: '材質與紋理', zh: '緞面', en: 'Satin', img: '' },
  { cat: '材質與紋理', zh: '磨砂玻璃', en: 'Frosted Glass', img: '' },
  { cat: '材質與紋理', zh: '七彩玻璃', en: 'Iridescent Glass', img: '' },

  // 髮型
  { cat: '髮型', zh: '公主捲髮', en: 'Princess Curls', img: '' },
  { cat: '髮型', zh: '高馬尾', en: 'High Ponytail', img: '' },
  { cat: '髮型', zh: '鮑伯頭', en: 'Bob Cut', img: '' },
  { cat: '髮型', zh: '窗簾瀏海', en: 'Curtain Bangs', img: '' },
  { cat: '髮型', zh: '凌亂包頭', en: 'Messy Bun', img: '' }
];