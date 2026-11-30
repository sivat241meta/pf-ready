import type { UiLang } from './i18n'
import type { GridRow, IssueCode } from './types'

/** One plain sentence per problem: what is wrong, in words a worker uses. No values. */
export const PLAIN: Record<IssueCode, string> = {
  NAME_MISMATCH: 'Your name in EPFO is not the same as on your Aadhaar.',
  NAME_ORDER_OR_INITIALS: 'Your name is written with initials or in a different order.',
  DOB_DAY_MONTH_SWAP: 'Your birth date has the day and the month swapped.',
  DOB_MISMATCH: 'Your birth date is different between your documents.',
  GENDER_MISMATCH: 'Your gender in EPFO is not the same as on Aadhaar.',
  AADHAAR_INVALID: 'The Aadhaar number does not look valid. One digit may be wrong.',
  AADHAAR_LAST4_MISMATCH: 'EPFO has a different Aadhaar number linked to your UAN.',
  PAN_FORMAT_INVALID: 'The PAN number is not in the right format.',
  PAN_NOT_INDIVIDUAL: 'This PAN does not look like a personal PAN.',
  PAN_SURNAME_LETTER: 'The PAN letters do not match your surname. Please check it.',
  PAN_NAME_MISMATCH: 'Your name on PAN is different from Aadhaar.',
  PAN_DOB_MISMATCH: 'Your birth date on PAN is different from Aadhaar.',
  BANK_NAME_MISMATCH: 'The bank account is not in your name as written in EPFO.',
  IFSC_INVALID: 'The bank IFSC code is not in the right format.',
  BANK_ACCOUNT_MISMATCH: 'The bank account in EPFO is not the one on your passbook.',
  BANK_KYC_NOT_APPROVED: 'Your bank details are not approved by your employer yet.',
  EXIT_DATE_MISSING: 'Your employer has not marked your exit date yet.',
  MISSING_DOCUMENT: 'A document is missing, so this could not be checked.',
}

export const ROW_LABEL: Record<GridRow, string> = {
  name: 'Name',
  dob: 'Date of birth',
  gender: 'Gender',
  aadhaar: 'Aadhaar number',
  pan: 'PAN',
  bank: 'Bank account',
  exit: 'Date of exit',
}

export const PLAIN_TA: Record<IssueCode, string> = {
  NAME_MISMATCH: 'EPFO-இல் உள்ள உங்கள் பெயர் ஆதாரில் உள்ளதைப் போல் இல்லை.',
  NAME_ORDER_OR_INITIALS: 'உங்கள் பெயர் initial-உடன் அல்லது வேறு வரிசையில் எழுதப்பட்டுள்ளது.',
  DOB_DAY_MONTH_SWAP: 'உங்கள் பிறந்த தேதியில் நாளும் மாதமும் இடம் மாறியுள்ளன.',
  DOB_MISMATCH: 'உங்கள் ஆவணங்களில் பிறந்த தேதி வேறு வேறாக உள்ளது.',
  GENDER_MISMATCH: 'EPFO-இல் உள்ள பாலினம் ஆதாரில் உள்ளதைப் போல் இல்லை.',
  AADHAAR_INVALID: 'ஆதார் எண் சரியாகத் தெரியவில்லை. ஒரு இலக்கம் தவறாக இருக்கலாம்.',
  AADHAAR_LAST4_MISMATCH: 'உங்கள் UAN-உடன் EPFO-இல் வேறு ஆதார் எண் இணைக்கப்பட்டுள்ளது.',
  PAN_FORMAT_INVALID: 'PAN எண் சரியான வடிவத்தில் இல்லை.',
  PAN_NOT_INDIVIDUAL: 'இது தனிநபர் PAN போல் தெரியவில்லை.',
  PAN_SURNAME_LETTER: 'PAN எழுத்துகள் உங்கள் குடும்பப் பெயருடன் பொருந்தவில்லை. சரிபார்க்கவும்.',
  PAN_NAME_MISMATCH: 'PAN-இல் உள்ள பெயர் ஆதாரிலிருந்து வேறுபடுகிறது.',
  PAN_DOB_MISMATCH: 'PAN-இல் உள்ள பிறந்த தேதி ஆதாரிலிருந்து வேறுபடுகிறது.',
  BANK_NAME_MISMATCH: 'வங்கிக் கணக்கு EPFO-இல் உள்ள உங்கள் பெயரில் இல்லை.',
  IFSC_INVALID: 'வங்கியின் IFSC குறியீடு சரியான வடிவத்தில் இல்லை.',
  BANK_ACCOUNT_MISMATCH: 'EPFO-இல் உள்ள வங்கிக் கணக்கு உங்கள் பாஸ்புக்கில் உள்ளது அல்ல.',
  BANK_KYC_NOT_APPROVED: 'உங்கள் வங்கி விவரங்களை உங்கள் நிறுவனம் இன்னும் அங்கீகரிக்கவில்லை.',
  EXIT_DATE_MISSING: 'நீங்கள் வேலை விட்ட தேதியை உங்கள் நிறுவனம் இன்னும் குறிக்கவில்லை.',
  MISSING_DOCUMENT: 'ஒரு ஆவணம் இல்லாததால் இதைச் சரிபார்க்க முடியவில்லை.',
}

export const PLAIN_HI: Record<IssueCode, string> = {
  NAME_MISMATCH: 'EPFO में आपका नाम आधार जैसा नहीं है।',
  NAME_ORDER_OR_INITIALS: 'आपका नाम इनिशियल के साथ या अलग क्रम में लिखा है।',
  DOB_DAY_MONTH_SWAP: 'आपकी जन्म तिथि में दिन और महीना उलट गए हैं।',
  DOB_MISMATCH: 'आपके दस्तावेज़ों में जन्म तिथि अलग-अलग है।',
  GENDER_MISMATCH: 'EPFO में आपका लिंग आधार जैसा नहीं है।',
  AADHAAR_INVALID: 'आधार नंबर सही नहीं लग रहा। शायद एक अंक गलत है।',
  AADHAAR_LAST4_MISMATCH: 'EPFO में आपके UAN से कोई दूसरा आधार नंबर जुड़ा है।',
  PAN_FORMAT_INVALID: 'PAN नंबर सही फ़ॉर्मेट में नहीं है।',
  PAN_NOT_INDIVIDUAL: 'यह व्यक्तिगत PAN जैसा नहीं लगता।',
  PAN_SURNAME_LETTER: 'PAN के अक्षर आपके उपनाम से मेल नहीं खाते। कृपया जाँच लें।',
  PAN_NAME_MISMATCH: 'PAN पर आपका नाम आधार से अलग है।',
  PAN_DOB_MISMATCH: 'PAN पर आपकी जन्म तिथि आधार से अलग है।',
  BANK_NAME_MISMATCH: 'बैंक खाता EPFO में लिखे आपके नाम पर नहीं है।',
  IFSC_INVALID: 'बैंक का IFSC कोड सही फ़ॉर्मेट में नहीं है।',
  BANK_ACCOUNT_MISMATCH: 'EPFO में दर्ज बैंक खाता आपकी पासबुक वाला नहीं है।',
  BANK_KYC_NOT_APPROVED: 'आपकी कंपनी ने अभी आपके बैंक विवरण को मंज़ूरी नहीं दी है।',
  EXIT_DATE_MISSING: 'आपकी कंपनी ने अभी आपकी नौकरी छोड़ने की तारीख़ (exit date) दर्ज नहीं की है।',
  MISSING_DOCUMENT: 'एक दस्तावेज़ नहीं है, इसलिए इसे जाँचा नहीं जा सका।',
}

/** The plain sentence for a problem in the interface language. */
export function plainFor(lang: UiLang, code: IssueCode): string {
  return (lang === 'ta' ? PLAIN_TA : lang === 'hi' ? PLAIN_HI : PLAIN)[code]
}
