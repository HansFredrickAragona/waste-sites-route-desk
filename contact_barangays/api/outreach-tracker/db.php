<?php
declare(strict_types=1);

const MEETING_STATUSES = ['Scheduled', 'Complete', 'Not set'];

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $driver = getenv('DB_DRIVER') ?: 'sqlite';
    if ($driver === 'pgsql') {
        $dsn = sprintf(
            'pgsql:host=%s;port=%s;dbname=%s',
            getenv('DB_HOST') ?: '127.0.0.1',
            getenv('DB_PORT') ?: '5432',
            getenv('DB_DATABASE') ?: 'outreach_tracker'
        );
        $pdo = new PDO($dsn, getenv('DB_USERNAME') ?: 'postgres', getenv('DB_PASSWORD') ?: '');
    } else {
        $storage = __DIR__ . '/storage';
        if (!is_dir($storage)) {
            mkdir($storage, 0777, true);
        }
        $pdo = new PDO('sqlite:' . $storage . '/outreach.sqlite');
        $pdo->exec('PRAGMA foreign_keys = ON');
    }

    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    ensure_schema($pdo, $driver);
    return $pdo;
}

function ensure_schema(PDO $pdo, string $driver): void
{
    $exists = $driver === 'pgsql'
        ? $pdo->query("SELECT to_regclass('public.meetings')")->fetchColumn()
        : $pdo->query("SELECT name FROM sqlite_master WHERE type='table' AND name='meetings'")->fetchColumn();
    if ($exists) {
        return;
    }
    $file = __DIR__ . ($driver === 'pgsql' ? '/schema.postgres.sql' : '/schema.sqlite.sql');
    $pdo->exec(file_get_contents($file));
}

function json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        respond(['error' => 'Request body must be JSON.'], 400);
    }
    return $data;
}

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function meeting_status(string $value): string
{
    $normalized = trim($value);
    foreach (MEETING_STATUSES as $status) {
        if (strcasecmp($status, $normalized) === 0) {
            return $status;
        }
    }
    respond(['error' => 'Status must be Scheduled, Complete, or Not set.'], 422);
}

function validate_meeting(array $input, PDO $pdo): array
{
    $barangayId = (int) ($input['barangay_id'] ?? 0);
    $stmt = $pdo->prepare('SELECT id, name FROM barangays WHERE id = ?');
    $stmt->execute([$barangayId]);
    $barangay = $stmt->fetch();
    if (!$barangay) {
        respond(['error' => 'Select a valid barangay.'], 422);
    }

    $date = trim((string) ($input['meeting_date'] ?? ''));
    if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        respond(['error' => 'Meeting date must be YYYY-MM-DD.'], 422);
    }

    return [
        'barangay_id' => (int) $barangay['id'],
        'barangay_name' => $barangay['name'],
        'meeting_date' => $date,
        'meeting_time' => trim((string) ($input['meeting_time'] ?? '')),
        'status' => meeting_status((string) ($input['status'] ?? 'Not set')),
        'remark' => trim((string) ($input['remark'] ?? '')),
    ];
}
