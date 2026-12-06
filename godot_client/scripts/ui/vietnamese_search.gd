extends RefCounted

static func normalize(text: String) -> String:
	var s = text.to_lower().strip_edges()
	for mark in ["\u0300", "\u0301", "\u0303", "\u0309", "\u0323", "\u0302", "\u0306", "\u031b"]:
		s = s.replace(mark, "")
	var char_map := {
		"a": ["à","á","ả","ã","ạ","ă","ằ","ắ","ẳ","ẵ","ặ","â","ầ","ấ","ẩ","ẫ","ậ"],
		"d": ["đ", "Đ"],
		"e": ["è","é","ẻ","ẽ","ẹ","ê","ề","ế","ể","ễ","ệ"],
		"i": ["ì","í","ỉ","ĩ","ị"],
		"o": ["ò","ó","ỏ","õ","ọ","ô","ồ","ố","ổ","ỗ","ộ","ơ","ờ","ớ","ở","ỡ","ợ"],
		"u": ["ù","ú","ủ","ũ","ụ","ư","ừ","ứ","ử","ữ","ự"],
		"y": ["ỳ","ý","ỷ","ỹ","ỵ"]
	}
	for target in char_map:
		for ch in char_map[target]:
			s = s.replace(ch, target)
	return s

static func matches(target_text: String, query: String) -> bool:
	var q = normalize(query)
	if q.is_empty():
		return true
	var t = normalize(target_text)
	if t.contains(q):
		return true
	var tokens = q.split(" ", false)
	if tokens.size() > 1:
		for token in tokens:
			if not t.contains(token):
				return false
		return true
	return false
