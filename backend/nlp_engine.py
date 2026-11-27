import re
import uuid
from typing import List, Dict, Any, Optional, Tuple
from models import ParsedOperation, VoiceProcessResponse

# Common word numbers in Hindi / Bengali / Hinglish / Regional
NUMBER_WORDS = {
    'ek': 1, 'do': 2, 'teen': 3, 'tin': 3, 'char': 4, 'paanch': 5, 'panch': 5, 'chhe': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'noy': 9, 'das': 10, 'dosh': 10,
    'sau': 100, 'sho': 100, 'eksho': 100, 'doso': 200, 'doshaw': 200, 'tinsho': 300, 'charsho': 400, 'panchsho': 500, 'hazaar': 1000, 'hazar': 1000, 'hajar': 1000,
    'kilo': 1, 'aadha': 0.5, 'adha': 0.5, 'quarter': 0.25, 'derh': 1.5, 'dhai': 2.5,
    # Devanagari numerals
    '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9, '१०': 10
}

UNIT_MAP = {
    'kg': 'kg', 'kilo': 'kg', 'kilogram': 'kg', 'kilos': 'kg',
    'g': 'g', 'gram': 'g', 'grams': 'g', 'gm': 'g',
    'l': 'litre', 'litre': 'litre', 'litres': 'litre', 'ltr': 'litre', 'liter': 'litre',
    'packet': 'packet', 'packets': 'packet', 'pkt': 'packet', 'pkts': 'packet', 'pau': 'packet', 'pack': 'packet',
    'piece': 'piece', 'pieces': 'piece', 'pc': 'piece', 'pcs': 'piece', 'nag': 'piece', 'ta': 'piece', 'ti': 'piece',
    'box': 'box', 'boxes': 'box', 'peti': 'box', 'dabba': 'box', 'carton': 'box',
    'bora': 'sack', 'sack': 'sack', 'bori': 'sack'
}

def detect_language(text: str) -> str:
    text_lower = text.lower()
    
    # Devanagari script detection
    if re.search(r'[\u0900-\u097F]', text):
        return 'hindi'

    # Bengali / Benglish cues
    bengali_cues = ['taka', 'koto', 'diyechhilam', 'ferot', 'dilo', 'koro', 'aro', 'bikri', 'holo', 'achhe', 'shodh', 'ebong', 'aar', 'kaku', 'dadu', 'da', 'babu', 'kinechhi', 'dao', 'dilam']
    if any(re.search(r'\b' + re.escape(w) + r'\b', text_lower) for w in bengali_cues):
        return 'benglish'
    
    # South Indian / Tanglish cues
    tanglish_cues = ['anna', 'kuduthanga', 'podu', 'kadan', 'kudutha', 'panam', 'paal']
    if any(re.search(r'\b' + re.escape(w) + r'\b', text_lower) for w in tanglish_cues):
        return 'tanglish'

    # English cues
    english_cues = ['credit', 'repay', 'repaid', 'balance', 'stock', 'inventory', 'customer', 'paid', 'add', 'what is', 'give', 'received']
    eng_matches = sum(1 for w in english_cues if re.search(r'\b' + re.escape(w) + r'\b', text_lower))
    if eng_matches >= 2 and not any(w in text_lower for w in ['ko', 'ne', 'ka', 'ki', 'ke', 'aur']):
        return 'english'
    
    return 'hinglish'

def split_compound_utterance(transcript: str) -> List[str]:
    """
    Split complex utterances containing multiple actions connected by:
    'aur', 'tatha', 'ebong', 'ar', 'and', 'plus', commas, semicolons, 'phir', 'then'
    """
    cleaned = transcript.strip()
    # Replace conjunctions with delimiter pipes while preserving semantic boundaries
    delimiters = [
        r'\s+aur\s+',
        r'\s+ebong\s+',
        r'\s+ar\s+(?=[a-zA-Z0-9\u0900-\u097F])',
        r'\s+aar\s+(?=[a-zA-Z0-9\u0900-\u097F])',
        r'\s+and\s+',
        r'\s+tatha\s+',
        r'\s*;\s*',
        r',\s+(?=(?:raju|sharma|suman|verma|pooja|anand|sunita|[0-9]+|kal|aaj|stock|chini|aloo|pyaaz|maggi|amul|atta|tel|dal|chawal)\b)',
        r'\s+phir\s+',
        r'\s+then\s+',
        r'\s+tarpore\s+'
    ]
    
    unified = cleaned
    for pattern in delimiters:
        unified = re.sub(pattern, ' ||| ', unified, flags=re.IGNORECASE)
    
    segments = [s.strip() for s in unified.split('|||') if s.strip()]
    if not segments:
        return [cleaned]
    return segments

def extract_numbers_and_amount(segment: str) -> Tuple[float, Optional[float], Optional[str]]:
    """
    Extract amount (rupees/taka) and quantity + unit
    """
    lower = segment.lower()
    
    # Detect currency cues: 300 rupaye, 300 rs, rs 300, 300 taka, ₹300, 300 ka
    amt = 0.0
    qty = 0.0
    unit = None
    
    # 1. Match explicit quantity and unit: e.g. "5 kilo", "20 kg", "5 packet", "2 litre"
    qty_unit_match = re.search(r'(\d+(?:\.\d+)?)\s*(kilo|kg|kilogram|gram|gm|g|litre|ltr|l|liter|packet|packets|pkt|pkts|piece|pieces|pcs|pc|box|boxes|peti|dabba|bora)', lower)
    if qty_unit_match:
        qty = float(qty_unit_match.group(1))
        raw_u = qty_unit_match.group(2)
        unit = UNIT_MAP.get(raw_u, raw_u)
    
    # 2. Match currency amount: e.g. "300 rupaye", "₹300", "300 taka", "300 rs", "300 ka", "300 cash"
    amt_match = re.search(r'(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:rupaye|rupee|rupees|taka|rs|ka|cash|udhaar|udhar|baki|jama)?', lower)
    
    # Search all numbers
    all_numbers = re.findall(r'\b\d+(?:\.\d+)?\b', lower)
    
    if all_numbers:
        # If we already found qty, amount is likely the other number
        for num_str in all_numbers:
            val = float(num_str)
            if qty_unit_match and val == qty and len(all_numbers) > 1:
                continue
            # Check context around this number
            if re.search(r'\b' + re.escape(num_str) + r'\s*(?:rupaye|rupee|rupees|taka|rs|baki|udhaar|udhar|cash|jama|ka)\b', lower):
                amt = val
                break
            elif not amt:
                amt = val
                
    # Check word numbers like 'panch sau' = 500
    if amt == 0.0:
        if 'panch sau' in lower or 'paanch sau' in lower or '5 sau' in lower:
            amt = 500.0
        elif 'teen sau' in lower or 'tinsho' in lower or '3 sau' in lower:
            amt = 300.0
        elif 'doso' in lower or 'do sau' in lower or '2 sau' in lower:
            amt = 200.0
        elif 'ek hazar' in lower or 'ek hazaar' in lower or '1000' in lower:
            amt = 1000.0
            
    return amt, qty, unit

def match_customer(segment: str, known_customers: List[Dict[str, Any]]) -> Tuple[Optional[str], Optional[str], float]:
    lower = segment.lower()
    
    # Devanagari Hindi name aliases
    devanagari_names = {
        'राजू': ('Raju', 'cust_raju'),
        'शर्मा': ('Sharma ji', 'cust_sharma'),
        'सुमन': ('Suman', 'cust_suman'),
        'वर्मा': ('Verma Uncle', 'cust_verma'),
        'पूजा': ('Pooja Didi', 'cust_pooja'),
        'आनंद': ('Anand Bhai (Chai Wala)', 'cust_anand'),
        'सुनीता': ('Sunita Devi', 'cust_sunita'),
    }
    for dev_name, (c_name, c_id) in devanagari_names.items():
        if dev_name in segment:
            return c_name, c_id, 0.98

    # Check for direct or honorific matches
    for cust in known_customers:
        c_name = cust['name'].lower()
        # Extract base name without 'ji', 'uncle', 'didi', 'bhai', 'kaku', 'anna', 'dadu', 'da'
        base_match = re.sub(r'\s*(ji|uncle|didi|bhai|bhaiya|kaku|dadu|da|anna|devi|stores|shop|babu)\b', '', c_name).strip()
        
        # Word boundary match
        if re.search(r'\b' + re.escape(base_match) + r'\b', lower):
            return cust['name'], cust['id'], 0.95
        if re.search(r'\b' + re.escape(c_name) + r'\b', lower):
            return cust['name'], cust['id'], 0.98

    # Generic name detection if proper noun is mentioned before 'ko', 'ne', 'er', 'ke', 'ku'
    # Exclude common adverbs and stop words
    stop_words = {'kal', 'aaj', 'parso', 'tarikh', 'mahine', 'bhai', 'uncle', 'kaku', 'didi', 'ji', 'sir', 'madam', 'total', 'sabse', 'dukan', 'shop', 'stock', 'add', 'aaya', 'bik', 'cash'}
    name_cue = re.search(r'\b([A-Z][a-z]+|raju|suman|sharma|verma|pooja|anand|sunita|ramesh|deepak|amit|mukesh)\s*(?:ko|ne|ji|er|kaku|ke|ku|anna|dadu)?\b', segment, re.IGNORECASE)
    if name_cue:
        found_name = name_cue.group(1).title()
        if found_name.lower() not in stop_words:
            return found_name, None, 0.70

    return None, None, 0.0

def match_product(segment: str, known_products: List[Dict[str, Any]]) -> Tuple[Optional[str], Optional[str], Optional[str], float]:
    lower = segment.lower()
    
    # Keyword synonyms
    aliases = {
        'chini': ('prod_chini', 'Chini (Sugar)', 'kg'),
        'sugar': ('prod_chini', 'Chini (Sugar)', 'kg'),
        'aloo': ('prod_aloo', 'Aloo (Potato)', 'kg'),
        'alu': ('prod_aloo', 'Aloo (Potato)', 'kg'),
        'potato': ('prod_aloo', 'Aloo (Potato)', 'kg'),
        'pyaaz': ('prod_pyaaz', 'Pyaaz (Onion)', 'kg'),
        'pyaj': ('prod_pyaaz', 'Pyaaz (Onion)', 'kg'),
        'onion': ('prod_pyaaz', 'Pyaaz (Onion)', 'kg'),
        'maggi': ('prod_maggi', 'Maggi 2-Minute Noodles', 'packet'),
        'noodles': ('prod_maggi', 'Maggi 2-Minute Noodles', 'packet'),
        'atta': ('prod_atta', 'Aashirvaad Atta 10kg', 'packet'),
        'aata': ('prod_atta', 'Aashirvaad Atta 10kg', 'packet'),
        'oil': ('prod_oil', 'Fortune Mustard Oil 1L', 'litre'),
        'tel': ('prod_oil', 'Fortune Mustard Oil 1L', 'litre'),
        'sarso': ('prod_oil', 'Fortune Mustard Oil 1L', 'litre'),
        'dal': ('prod_dal', 'Toor Dal (Arhar)', 'kg'),
        'arhar': ('prod_dal', 'Toor Dal (Arhar)', 'kg'),
        'milk': ('prod_milk', 'Amul Taaza Milk 500ml', 'packet'),
        'doodh': ('prod_milk', 'Amul Taaza Milk 500ml', 'packet'),
        'dudh': ('prod_milk', 'Amul Taaza Milk 500ml', 'packet'),
        'amul': ('prod_milk', 'Amul Taaza Milk 500ml', 'packet'),
        'parle': ('prod_parleg', 'Parle-G Glucose Biscuit', 'packet'),
        'biscuit': ('prod_parleg', 'Parle-G Glucose Biscuit', 'packet'),
        'rice': ('prod_rice', 'Basmati Rice Super', 'kg'),
        'chawal': ('prod_rice', 'Basmati Rice Super', 'kg'),
    }
    
    for word, (pid, pname, p_unit) in aliases.items():
        if re.search(r'\b' + re.escape(word) + r'\b', lower):
            return pname, pid, p_unit, 0.95
            
    for prod in known_products:
        p_name = prod['name'].lower()
        if prod.get('hindi_name') and prod['hindi_name'] in segment:
            return prod['name'], prod['id'], prod['unit'], 0.95
        if re.search(r'\b' + re.escape(p_name.split()[0].lower()) + r'\b', lower):
            return prod['name'], prod['id'], prod['unit'], 0.90
            
    return None, None, None, 0.0

def parse_segment(
    segment: str,
    lang: str,
    known_customers: List[Dict[str, Any]],
    known_products: List[Dict[str, Any]]
) -> ParsedOperation:
    lower = segment.lower().strip()
    op_id = f"op_{uuid.uuid4().hex[:8]}"
    
    amt, qty, unit = extract_numbers_and_amount(segment)
    cust_name, cust_id, cust_conf = match_customer(segment, known_customers)
    prod_name, prod_id, prod_default_unit, prod_conf = match_product(segment, known_products)
    
    if not unit and prod_default_unit:
        unit = prod_default_unit

    # Determine Intent
    intent = "credit"
    confidence = 0.92
    needs_clarification = False
    clarification_reason = None
    suggested_voice = ""

    # Inquiry check
    inquiry_cues = ['kitna baki', 'koto baki', 'kitna udhaar', 'total kitna', 'hisaab batao', 'balance kitna', 'koto taka baki', 'how much balance', 'what is', 'check balance', 'balance']
    if any(q in lower for q in inquiry_cues) and not any(w in lower for w in ['bik gaya', 'bikri']):
        intent = "balance_inquiry"
        if not cust_name:
            needs_clarification = True
            clarification_reason = "Customer name is missing for balance inquiry."
            suggested_voice = "Kis customer ka baki hisaab dekhna hai?"
        else:
            if lang in ['bengali', 'benglish']:
                suggested_voice = f"{cust_name} er total hisaab check kora hochhe."
            elif lang == 'english':
                suggested_voice = f"Checking total balance for {cust_name}."
            else:
                suggested_voice = f"{cust_name} ka total hisaab check kar rahe hain."
        return ParsedOperation(
            operation_id=op_id,
            intent=intent,
            customer_name=cust_name,
            customer_id=cust_id,
            original_segment=segment,
            confidence=0.96,
            needs_clarification=needs_clarification,
            clarification_reason=clarification_reason,
            suggested_voice_response=suggested_voice
        )

    # Adjustment check
    if any(w in lower for w in ['adjust kar', 'adjust koro', 'adjust kar dena', 'adjustment']):
        intent = "adjustment"
        if amt <= 0:
            needs_clarification = True
            clarification_reason = "Adjustment amount is missing."
            suggested_voice = "Kitna amount adjust karna hai?"
        else:
            suggested_voice = f"₹{int(amt)} ka adjustment darj kiya jaa raha hai."
        return ParsedOperation(
            operation_id=op_id,
            intent=intent,
            customer_name=cust_name,
            customer_id=cust_id,
            amount=amt,
            original_segment=segment,
            confidence=0.90,
            needs_clarification=needs_clarification,
            clarification_reason=clarification_reason,
            suggested_voice_response=suggested_voice
        )

    # Stock-In check
    stock_in_cues = ['stock add', 'aaya', 'elo', 'maal aaya', 'stock barhao', 'godown me aaya', 'delivery aayi', 'restock', 'add stock', 'kinechhi', 'kinechi']
    # Stock-Out check
    stock_out_cues = ['bik gaya', 'bikri holo', 'becha', 'sale hua', 'out of stock', 'khatam ho raha', 'sold']

    if any(c in lower for c in stock_in_cues) or (prod_name and ('add' in lower or 'aaya' in lower or 'elo' in lower)):
        intent = "stock_in"
        if not prod_name:
            needs_clarification = True
            clarification_reason = "Product name not detected for stock addition."
            suggested_voice = "Kaunsa product aaya hai?"
        elif qty <= 0:
            needs_clarification = True
            clarification_reason = "Quantity is missing for stock addition."
            suggested_voice = f"{prod_name} ki kitni quantity aayi hai?"
        else:
            if lang in ['bengali', 'benglish']:
                suggested_voice = f"{prod_name} er {qty} {unit or 'unit'} stock jog kora holo."
            elif lang == 'english':
                suggested_voice = f"Added {qty} {unit or 'unit'} stock of {prod_name}."
            else:
                suggested_voice = f"{prod_name} ka {qty} {unit or 'unit'} stock add ho jayega."
        return ParsedOperation(
            operation_id=op_id,
            intent=intent,
            product_name=prod_name,
            product_id=prod_id,
            quantity=qty,
            unit=unit or "unit",
            payment_method="none",
            original_segment=segment,
            confidence=0.95,
            needs_clarification=needs_clarification,
            clarification_reason=clarification_reason,
            suggested_voice_response=suggested_voice
        )

    if any(c in lower for c in stock_out_cues):
        intent = "stock_out"
        if not prod_name:
            needs_clarification = True
            clarification_reason = "Product name not detected for sale/reduction."
            suggested_voice = "Kaunsa product bika hai?"
        elif qty <= 0:
            needs_clarification = True
            clarification_reason = "Quantity is missing for stock reduction."
            suggested_voice = f"{prod_name} ki kitni quantity biki hai?"
        else:
            if lang in ['bengali', 'benglish']:
                suggested_voice = f"{prod_name} er {qty} {unit or 'unit'} bikri darj kora holo."
            elif lang == 'english':
                suggested_voice = f"Deducted {qty} {unit or 'unit'} sale for {prod_name}."
            else:
                suggested_voice = f"{prod_name} ka {qty} {unit or 'unit'} stock kam kar diya jayega."
        return ParsedOperation(
            operation_id=op_id,
            intent=intent,
            product_name=prod_name,
            product_id=prod_id,
            quantity=qty,
            unit=unit or "unit",
            payment_method="cash",
            original_segment=segment,
            confidence=0.95,
            needs_clarification=needs_clarification,
            clarification_reason=clarification_reason,
            suggested_voice_response=suggested_voice
        )

    # Repayment check
    repay_cues = ['wapas', 'ferot', 'cash diye', 'jama', 'shodh', 'chukaya', 'diye dilo', 'repaid', 'paid', 'payment diya', 'kuduthanga', 'payment']
    if any(c in lower for c in repay_cues):
        intent = "repayment"
        if not cust_name:
            needs_clarification = True
            clarification_reason = "Customer name is missing or unclear for repayment."
            suggested_voice = "Kis customer ne paise wapas diye?"
        elif amt <= 0:
            needs_clarification = True
            clarification_reason = "Repayment amount is missing."
            suggested_voice = f"{cust_name} ne kitne rupaye diye?"
        else:
            if lang in ['bengali', 'benglish']:
                suggested_voice = f"{cust_name} theke {int(amt)} taka ferot jama hoyeche."
            elif lang == 'english':
                suggested_voice = f"Received ₹{int(amt)} repayment from {cust_name}."
            else:
                suggested_voice = f"{cust_name} se ₹{int(amt)} jama prapt hue."
        return ParsedOperation(
            operation_id=op_id,
            intent=intent,
            customer_name=cust_name,
            customer_id=cust_id,
            amount=amt,
            payment_method="cash",
            original_segment=segment,
            confidence=0.96,
            needs_clarification=needs_clarification,
            clarification_reason=clarification_reason,
            suggested_voice_response=suggested_voice
        )

    # Default to Credit
    intent = "credit"
    if not cust_name:
        needs_clarification = True
        clarification_reason = "Customer name is missing or ambiguous."
        suggested_voice = "Kiske khate me udhaar likhna hai?"
    elif amt <= 0:
        needs_clarification = True
        clarification_reason = "Credit amount is missing or invalid."
        suggested_voice = f"{cust_name} ko kitne rupaye ka udhaar likhna hai?"
    else:
        if lang in ['bengali', 'benglish']:
            suggested_voice = f"{cust_name} ke {int(amt)} taka baki darj kora hoyeche."
        elif lang == 'english':
            suggested_voice = f"Recorded ₹{int(amt)} credit for {cust_name}."
        elif lang == 'tanglish':
            suggested_voice = f"{cust_name}-ku ₹{int(amt)} kadan podalachu."
        else:
            suggested_voice = f"{cust_name} ko ₹{int(amt)} ka udhaar darj kiya gaya."

    return ParsedOperation(
        operation_id=op_id,
        intent=intent,
        customer_name=cust_name,
        customer_id=cust_id,
        amount=amt,
        payment_method="credit",
        original_segment=segment,
        confidence=0.94 if not needs_clarification else 0.60,
        needs_clarification=needs_clarification,
        clarification_reason=clarification_reason,
        suggested_voice_response=suggested_voice
    )

def process_voice_transcript(
    transcript: str,
    known_customers: List[Dict[str, Any]],
    known_products: List[Dict[str, Any]]
) -> VoiceProcessResponse:
    lang = detect_language(transcript)
    segments = split_compound_utterance(transcript)
    
    operations: List[ParsedOperation] = []
    last_customer_name = None
    last_customer_id = None

    for seg in segments:
        op = parse_segment(seg, lang, known_customers, known_products)
        
        # Contextual carry-over for conversational continuity
        if not op.customer_name and last_customer_name and op.intent in ['credit', 'repayment', 'adjustment']:
            op.customer_name = last_customer_name
            op.customer_id = last_customer_id
            op.needs_clarification = False
            op.clarification_reason = None
            if lang == 'bengali':
                op.suggested_voice_response = f"{last_customer_name} ke {int(op.amount)} taka aro darj kora holo."
            else:
                op.suggested_voice_response = f"{last_customer_name} ke ₹{int(op.amount)} aur darj kiya gaya."
                
        if op.customer_name:
            last_customer_name = op.customer_name
            last_customer_id = op.customer_id

        operations.append(op)
        
    has_clarifications = any(op.needs_clarification for op in operations)
    
    # Combined Voice Response
    if has_clarifications:
        clarification_prompts = [op.suggested_voice_response for op in operations if op.needs_clarification and op.suggested_voice_response]
        combined_voice = " ".join(clarification_prompts)
    else:
        confirms = [op.suggested_voice_response for op in operations if op.suggested_voice_response]
        combined_voice = " ".join(confirms)
        
    overall_conf = round(sum(op.confidence for op in operations) / max(len(operations), 1), 2)
    
    return VoiceProcessResponse(
        transcript=transcript,
        detected_language=lang,
        operations=operations,
        overall_confidence=overall_conf,
        has_clarifications=has_clarifications,
        combined_voice_response=combined_voice
    )
