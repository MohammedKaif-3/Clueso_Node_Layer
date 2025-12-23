import { translate } from '@vitalets/google-translate-api';
import { Logger } from '../config/index.js';
const SUPPORTED_LANGS = ['hi', 'es', 'fr', 'de', 'pt', 'it', 'ja', 'ko', 'zh'];

export const translateText = async (text, targetLang) => {

  if (!SUPPORTED_LANGS.includes(targetLang)) {
    Logger.error('[NODE Service]: Unsupported language')
    return res.status(400).json({
      success: false,
      message: 'Unsupported language',
    });
  }
  
  const res = await translate(text, { to: targetLang });
  Logger.info('[NODE Service]: Language translation success')
  return res.text;
};
