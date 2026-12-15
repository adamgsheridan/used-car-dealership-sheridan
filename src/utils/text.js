// Turns a form value into clean text: anything that is not a plain string
// (for example a repeated field) becomes an empty string, control characters
// are removed (Postgres rejects null bytes), line endings are normalised, and
// the ends are trimmed. Tabs and new lines inside the text are kept.
export function cleanText(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value
        .replace(/\r\n?/g, '\n')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim();
}
