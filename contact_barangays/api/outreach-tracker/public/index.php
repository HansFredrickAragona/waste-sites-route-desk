<?php
declare(strict_types=1);

require __DIR__ . '/../db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$path = rtrim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/', '/');
$pdo = db();

if ($method === 'GET' && $path === '/api/health') {
    respond(['ok' => true, 'driver' => getenv('DB_DRIVER') ?: 'sqlite']);
}

if ($method === 'GET' && $path === '/api/state') {
    respond(state_payload($pdo));
}

if ($method === 'GET' && $path === '/api/meetings') {
    respond(['meetings' => all_meetings($pdo)]);
}

if ($method === 'POST' && $path === '/api/meetings') {
    $input = validate_meeting(json_body(), $pdo);
    $stmt = $pdo->prepare(
        'INSERT INTO meetings (barangay_id, barangay_name, meeting_date, meeting_time, status, remark)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute(array_values($input));
    respond(['meeting' => find_meeting($pdo, (int) $pdo->lastInsertId())], 201);
}

if (preg_match('#^/api/meetings/(\d+)$#', $path, $matches)) {
    $id = (int) $matches[1];
    $existing = find_meeting($pdo, $id);
    if (!$existing) {
        respond(['error' => 'Meeting not found.'], 404);
    }

    if ($method === 'PUT') {
        $body = json_body();
        if (isset($body['version']) && (int) $body['version'] !== (int) $existing['version']) {
            respond(['error' => 'This meeting changed elsewhere. Refresh and try again.'], 409);
        }
        $input = validate_meeting($body, $pdo);
        $stmt = $pdo->prepare(
            'UPDATE meetings SET barangay_id = ?, barangay_name = ?, meeting_date = ?, meeting_time = ?,
             status = ?, remark = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
        );
        $stmt->execute([...array_values($input), $id]);
        respond(['meeting' => find_meeting($pdo, $id)]);
    }

    if ($method === 'DELETE') {
        $body = json_body();
        if (isset($body['version']) && (int) $body['version'] !== (int) $existing['version']) {
            respond(['error' => 'This meeting changed elsewhere. Refresh and try again.'], 409);
        }
        $pdo->prepare('DELETE FROM meetings WHERE id = ?')->execute([$id]);
        respond(['deleted' => $id]);
    }
}

if ($method === 'POST' && $path === '/api/meetings/merge') {
    $body = json_body();
    $source = find_meeting($pdo, (int) ($body['source_id'] ?? 0));
    $target = find_meeting($pdo, (int) ($body['target_id'] ?? 0));
    if (!$source || !$target) {
        respond(['error' => 'Both meetings must exist.'], 404);
    }
    if ($source['barangay_id'] !== $target['barangay_id']) {
        respond(['error' => 'Meetings must belong to the same barangay.'], 422);
    }
    $remarks = array_values(array_unique(array_filter([
        trim((string) $target['remark']),
        trim((string) $source['remark']),
    ])));
    $stmt = $pdo->prepare(
        'UPDATE meetings SET remark = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    );
    $stmt->execute([implode("\n", $remarks), (int) $target['id']]);
    $pdo->prepare('DELETE FROM meetings WHERE id = ?')->execute([(int) $source['id']]);
    respond(['meeting' => find_meeting($pdo, (int) $target['id'])]);
}

respond(['error' => 'Not found.'], 404);

function state_payload(PDO $pdo): array
{
    $barangays = $pdo->query('SELECT * FROM barangays ORDER BY CAST(number AS INTEGER), name')->fetchAll();
    $meetings = all_meetings($pdo);
    $counts = ['total' => count($meetings), 'Scheduled' => 0, 'Complete' => 0, 'Not set' => 0];
    foreach ($meetings as $meeting) {
        $counts[$meeting['status']] = ($counts[$meeting['status']] ?? 0) + 1;
    }
    return ['barangays' => $barangays, 'meetings' => $meetings, 'counts' => $counts];
}

function all_meetings(PDO $pdo): array
{
    $rows = $pdo->query('SELECT * FROM meetings ORDER BY meeting_date DESC, meeting_time DESC, id DESC')->fetchAll();
    return array_map('shape_meeting', $rows);
}

function find_meeting(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM meetings WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ? shape_meeting($row) : null;
}

function shape_meeting(array $row): array
{
    $row['id'] = (int) $row['id'];
    $row['barangay_id'] = (int) $row['barangay_id'];
    $row['version'] = (int) $row['version'];
    return $row;
}
