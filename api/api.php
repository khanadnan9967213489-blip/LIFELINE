<?php
/**
 * LifeLine — REST API (MySQL backend).
 *
 *   GET  api.php?all=1            → full snapshot of every collection
 *   POST api.php  {collection, rows, updatedAt}  → replace one collection
 *
 * CORS is open so the site works both from XAMPP (htdocs) and from the
 * `npx serve` dev server on :3000 while MySQL runs on XAMPP.
 */
require __DIR__ . '/config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

const COLLECTIONS = [
    'donors', 'patients', 'camps', 'hospitals', 'inventory',
    'requests', 'sos', 'transfers', 'donations',
];

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $out = [];
        foreach (COLLECTIONS as $c) {
            $rows = db()->query("SELECT id, data, updated_at FROM `$c` ORDER BY id")->fetchAll();
            $out[$c] = array_map(
                fn($r) => ['row' => json_decode($r['data'], true), 'updatedAt' => (int)$r['updated_at']],
                $rows
            );
        }
        echo json_encode(['ok' => true, 'collections' => $out]);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $body = json_decode(file_get_contents('php://input'), true) ?: [];
        $c = $body['collection'] ?? '';
        if (!in_array($c, COLLECTIONS, true)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'unknown collection']);
            exit;
        }
        $rows = is_array($body['rows'] ?? null) ? $body['rows'] : [];
        $ts = (int)($body['updatedAt'] ?? 0) ?: (int)round(microtime(true) * 1000);

        db()->beginTransaction();
        db()->exec("DELETE FROM `$c`");
        $st = db()->prepare("INSERT INTO `$c` (id, data, updated_at) VALUES (?, ?, ?)");
        foreach ($rows as $r) {
            if (!is_array($r) || empty($r['id'])) continue;
            $st->execute([(string)$r['id'], json_encode($r, JSON_UNESCAPED_UNICODE), $ts]);
        }
        db()->commit();

        echo json_encode(['ok' => true, 'collection' => $c, 'updatedAt' => $ts, 'count' => count($rows)]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method not allowed']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
