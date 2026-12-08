<?php
declare(strict_types=1);

require __DIR__ . '/db.php';

$pdo = db();
$driver = getenv('DB_DRIVER') ?: 'sqlite';
$base = __DIR__ . '/../../outreach-tracker/data';
$contactsFile = $base . '/barangay-status.csv';
$meetingsFile = $base . '/meetings.csv';

foreach ([$contactsFile, $meetingsFile] as $file) {
    if (!is_file($file)) {
        fwrite(STDERR, "Missing CSV: $file\n");
        exit(1);
    }
}

if ($driver === 'pgsql') {
    $pdo->exec('TRUNCATE meetings, barangays RESTART IDENTITY CASCADE');
} else {
    $pdo->exec('DELETE FROM meetings');
    $pdo->exec('DELETE FROM barangays');
    $pdo->exec("DELETE FROM sqlite_sequence WHERE name IN ('meetings', 'barangays')");
}

function csv_rows(string $file): array
{
    $handle = fopen($file, 'r');
    if ($handle === false) {
        throw new RuntimeException("Cannot open $file");
    }
    $header = fgetcsv($handle);
    if ($header === false) {
        return [];
    }
    $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $header[0]);
    $rows = [];
    while (($values = fgetcsv($handle)) !== false) {
        if (count($values) === 1 && trim((string) $values[0]) === '') {
            continue;
        }
        $rows[] = array_combine($header, array_pad($values, count($header), ''));
    }
    fclose($handle);
    return $rows;
}

$insertBarangay = $pdo->prepare(
    'INSERT INTO barangays (number, name, email, barangay_phone, punong_name, punong_phone,
        email_sent, text_sent, replied, has_meeting, meeting_override)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);

$byName = [];
$contacts = csv_rows($contactsFile);
foreach ($contacts as $row) {
    $name = trim((string) ($row['Barangay Name'] ?? ''));
    $insertBarangay->execute([
        trim((string) ($row['No.'] ?? '')) ?: null,
        $name,
        (string) ($row['Barangay Email Address'] ?? ''),
        (string) ($row['Official Barangay Landline or Barangay CP Number'] ?? ''),
        (string) ($row['Name of Punong Barangay'] ?? ''),
        (string) ($row['Official Contact Number of Punong Barangay'] ?? ''),
        (string) ($row['Email sent'] ?? ''),
        (string) ($row['isTextSent'] ?? ''),
        (string) ($row['isreplied'] ?? ''),
        (string) ($row['isMeeting'] ?? 'No'),
        (string) ($row['Meeting override'] ?? ''),
    ]);
    $byName[$name] = (int) $pdo->lastInsertId();
}

$insertMeeting = $pdo->prepare(
    'INSERT INTO meetings (barangay_id, barangay_name, meeting_date, meeting_time, status, remark)
     VALUES (?, ?, ?, ?, ?, ?)'
);
$insertUnknown = $pdo->prepare('INSERT INTO barangays (name) VALUES (?)');

$meetings = csv_rows($meetingsFile);
$imported = 0;
foreach ($meetings as $row) {
    $name = trim((string) ($row['Barangay'] ?? ''));
    if ($name === '') {
        continue;
    }
    if (!isset($byName[$name])) {
        $insertUnknown->execute([$name]);
        $byName[$name] = (int) $pdo->lastInsertId();
    }
    $status = trim((string) ($row['Status'] ?? 'Not set'));
    if (!in_array($status, MEETING_STATUSES, true)) {
        $status = 'Not set';
    }
    $insertMeeting->execute([
        $byName[$name],
        $name,
        trim((string) ($row['Meeting date'] ?? '')),
        trim((string) ($row['Time'] ?? '')),
        $status,
        trim((string) ($row['Remark'] ?? '')),
    ]);
    $imported++;
}

printf("Seeded %d barangays and %d meetings into %s.\n", count($byName), $imported, $driver);
