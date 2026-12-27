// Đã lỗi thời: lịch sử chat sảnh nay lưu private trong TablesDB
// (guilds/lobby_chat_history_v1) qua server. Script cũ ghi vào collection
// công khai matchmaking_queue nên bị vô hiệu để không mở lại quyền any.
console.log("preserve_lobby_chat_history: obsolete, chat history is private TablesDB now");
