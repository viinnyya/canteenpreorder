// SQL snippets shared by the models. Timestamps are stored as UTC text "YYYY-MM-DD HH:MM:SS".
const NOW_UTC = "to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS')";

// Philippine (UTC+8) calendar date of a stored UTC timestamp, as 'YYYY-MM-DD'.
const manilaDate = (col) => `to_char(${col}::timestamp + interval '8 hours', 'YYYY-MM-DD')`;
// Philippine local time as 'YYYY-MM-DD HH24:MI'.
const manilaMinute = (col) => `to_char(${col}::timestamp + interval '8 hours', 'YYYY-MM-DD HH24:MI')`;
const manilaHour = (col) => `CAST(to_char(${col}::timestamp + interval '8 hours', 'HH24') AS INTEGER)`;

module.exports = { NOW_UTC, manilaDate, manilaMinute, manilaHour };
