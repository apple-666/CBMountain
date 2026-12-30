<?php
/**
 * 冬日旅行记 · 访问统计 / 点赞 / 事件记录 API（PHP 8 + MySQL）
 * 部署位置：/path/to/backend/api.php，配置：/path/to/backend/config.php
 * 入口：/CBMountain/api?action=visit|set_gender|like|event|stats|admin
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$configFile = getenv('CBM_DB_CONFIG') ?: (__DIR__ . '/config.php');
if (!is_file($configFile)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'config missing'], JSON_UNESCAPED_UNICODE);
    exit;
}
$cfg = require $configFile;

function out(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function valid_vid($vid): bool {
    return is_string($vid) && preg_match('/^[A-Za-z0-9_-]{8,64}$/', $vid) === 1;
}

function valid_gender($g): bool {
    return $g === '男' || $g === '女';
}

function pdo_connect(array $cfg): PDO {
    $dsn = 'mysql:host=' . $cfg['db_host'] . ';port=' . ($cfg['db_port'] ?? 3306) . ';dbname=' . $cfg['db_name'] . ';charset=utf8mb4';
    return new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function client_ip_hash(array $cfg): string {
    $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? ($_SERVER['REMOTE_ADDR'] ?? '');
    if (strpos($ip, ',') !== false) $ip = trim(explode(',', $ip)[0]);
    return hash('sha256', trim($ip) . '|' . ($cfg['ip_salt'] ?? 'cbm'));
}

function stats_public(PDO $pdo, string $vid = ''): array {
    $views = (int)$pdo->query("SELECT COUNT(*) FROM events WHERE event='page_view'")->fetchColumn();
    $likes = (int)$pdo->query("SELECT COUNT(*) FROM likes")->fetchColumn();
    $visitors = (int)$pdo->query("SELECT COUNT(*) FROM visitors")->fetchColumn();
    $liked = false;
    if ($vid !== '') {
        $st = $pdo->prepare("SELECT 1 FROM likes WHERE vid=? LIMIT 1");
        $st->execute([$vid]);
        $liked = (bool)$st->fetchColumn();
    }
    return ['ok' => true, 'views' => $views, 'likes' => $likes, 'visitors' => $visitors, 'liked' => $liked];
}

function add_event(PDO $pdo, string $vid, string $event, string $path, string $meta, string $ipHash): void {
    $st = $pdo->prepare("INSERT INTO events (vid, event, path, meta, ip_hash, created_at) VALUES (?,?,?,?,?,NOW())");
    $st->execute([$vid, substr($event, 0, 48), substr($path, 0, 128), substr($meta, 0, 480), $ipHash]);
}

try {
    $pdo = pdo_connect($cfg);
} catch (Throwable $e) {
    out(['ok' => false, 'error' => 'db connect failed'], 500);
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$ipHash = client_ip_hash($cfg);

try {
    if ($action === 'stats' && $method === 'GET') {
        $vid = isset($_GET['vid']) && valid_vid($_GET['vid']) ? $_GET['vid'] : '';
        $res = stats_public($pdo, $vid);
        // 附加性别统计（聚合，不含任何姓名）
        $g = [];
        foreach ($pdo->query("SELECT gender, COUNT(*) AS c FROM visitors WHERE gender IS NOT NULL GROUP BY gender") as $row) {
            $g[$row['gender']] = (int)$row['c'];
        }
        $res['gender'] = $g;
        out($res);
    }

    if ($action === 'visit' && $method === 'POST') {
        $b = body();
        $vid = $b['vid'] ?? '';
        if (!valid_vid($vid)) out(['ok' => false, 'error' => 'invalid vid'], 400);
        $gender = isset($b['gender']) && valid_gender($b['gender']) ? $b['gender'] : null;
        $path = substr((string)($b['path'] ?? ''), 0, 128);
        $referrer = substr((string)($b['referrer'] ?? ''), 0, 500);
        $from = substr((string)($b['from'] ?? ''), 0, 60);
        $ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250);

        $st = $pdo->prepare(
            "INSERT INTO visitors (vid, gender, ip_hash, user_agent, referrer, from_channel, first_seen, last_seen, visits, last_path)
             VALUES (?,?,?,?,?,?,NOW(),NOW(),1,?)
             ON DUPLICATE KEY UPDATE
                gender = COALESCE(VALUES(gender), gender),
                ip_hash = VALUES(ip_hash),
                user_agent = VALUES(user_agent),
                referrer = IF(VALUES(referrer) <> '', VALUES(referrer), referrer),
                from_channel = IF(VALUES(from_channel) <> '', VALUES(from_channel), from_channel),
                last_seen = NOW(),
                visits = visits + 1,
                last_path = VALUES(last_path)"
        );
        $st->execute([$vid, $gender, $ipHash, $ua, $referrer, $from, $path]);
        add_event($pdo, $vid, 'page_view', $path, '', $ipHash);
        out(stats_public($pdo, $vid));
    }

    if ($action === 'set_gender' && $method === 'POST') {
        $b = body();
        $vid = $b['vid'] ?? '';
        $gender = $b['gender'] ?? '';
        if (!valid_vid($vid) || !valid_gender($gender)) out(['ok' => false, 'error' => 'invalid params'], 400);
        $st = $pdo->prepare("UPDATE visitors SET gender=?, last_seen=last_seen WHERE vid=?");
        $st->execute([$gender, $vid]);
        if ($st->rowCount() === 0) {
            $chk = $pdo->prepare("SELECT 1 FROM visitors WHERE vid=?");
            $chk->execute([$vid]);
            if (!$chk->fetchColumn()) {
                $ins = $pdo->prepare("INSERT INTO visitors (vid, gender, ip_hash, user_agent, referrer, from_channel, first_seen, last_seen, visits, last_path) VALUES (?,?,?,?,?,?,NOW(),NOW(),0,'')");
                $ins->execute([$vid, $gender, $ipHash, substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250), '', '']);
            }
        }
        out(['ok' => true, 'gender' => $gender]);
    }

    if ($action === 'like' && $method === 'POST') {
        $b = body();
        $vid = $b['vid'] ?? '';
        if (!valid_vid($vid)) out(['ok' => false, 'error' => 'invalid vid'], 400);
        // 每人可无限次点赞：每次请求新增一条记录
        $pdo->prepare("INSERT INTO likes (vid, created_at) VALUES (?, NOW())")->execute([$vid]);
        add_event($pdo, $vid, 'like', '', '', $ipHash);
        $likes = (int)$pdo->query("SELECT COUNT(*) FROM likes")->fetchColumn();
        out(['ok' => true, 'liked' => true, 'likes' => $likes]);
    }

    if ($action === 'event' && $method === 'POST') {
        $b = body();
        $vid = $b['vid'] ?? '';
        $event = $b['event'] ?? '';
        if (!valid_vid($vid) || !preg_match('/^[a-z0-9_]{2,40}$/', (string)$event)) {
            out(['ok' => false, 'error' => 'invalid params'], 400);
        }
        add_event($pdo, $vid, $event, substr((string)($b['path'] ?? ''), 0, 128), substr((string)($b['meta'] ?? ''), 0, 480), $ipHash);
        out(['ok' => true]);
    }

    if ($action === 'admin') {
        $token = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
        if (!is_string($token) || !hash_equals((string)($cfg['admin_token'] ?? ''), $token)) {
            out(['ok' => false, 'error' => 'unauthorized'], 401);
        }
        $totals = [
            'views' => (int)$pdo->query("SELECT COUNT(*) FROM events WHERE event='page_view'")->fetchColumn(),
            'visitors' => (int)$pdo->query("SELECT COUNT(*) FROM visitors")->fetchColumn(),
            'likes' => (int)$pdo->query("SELECT COUNT(*) FROM likes")->fetchColumn(),
            'today_visitors' => (int)$pdo->query("SELECT COUNT(*) FROM visitors WHERE DATE(last_seen)=CURDATE()")->fetchColumn(),
            'today_views' => (int)$pdo->query("SELECT COUNT(*) FROM events WHERE event='page_view' AND DATE(created_at)=CURDATE()")->fetchColumn(),
        ];
        $gender = [];
        foreach ($pdo->query("SELECT COALESCE(gender,'未选择') AS g, COUNT(*) AS c FROM visitors GROUP BY g") as $r) {
            $gender[$r['g']] = (int)$r['c'];
        }
        $events = [];
        foreach ($pdo->query("SELECT event, COUNT(*) AS c FROM events GROUP BY event ORDER BY c DESC") as $r) {
            $events[$r['event']] = (int)$r['c'];
        }
        $channels = [];
        foreach ($pdo->query("SELECT COALESCE(NULLIF(from_channel,''),'直接访问') AS ch, COUNT(*) AS c FROM visitors GROUP BY ch ORDER BY c DESC") as $r) {
            $channels[$r['ch']] = (int)$r['c'];
        }
        $byDay = [];
        foreach ($pdo->query("SELECT DATE(created_at) AS d, COUNT(*) AS c FROM events WHERE event='page_view' GROUP BY d ORDER BY d DESC LIMIT 14") as $r) {
            $byDay[$r['d']] = (int)$r['c'];
        }
        $visitors = $pdo->query(
            "SELECT v.vid, COALESCE(v.gender,'') AS gender, v.visits, v.first_seen, v.last_seen, v.last_path,
                    v.from_channel, v.referrer, v.ip_hash, v.user_agent,
                    (SELECT COUNT(*) FROM likes l WHERE l.vid = v.vid) AS likes_count
             FROM visitors v
             ORDER BY v.last_seen DESC LIMIT 200"
        )->fetchAll();
        foreach ($visitors as &$v) {
            $v['ip_hash'] = $v['ip_hash'] ? substr($v['ip_hash'], 0, 12) : '';
        }
        unset($v);
        $recent = $pdo->query(
            "SELECT vid, event, path, meta, created_at FROM events ORDER BY id DESC LIMIT 50"
        )->fetchAll();
        out(['ok' => true, 'totals' => $totals, 'gender' => $gender, 'events' => $events, 'channels' => $channels, 'by_day' => $byDay, 'visitors' => $visitors, 'recent_events' => $recent]);
    }

    out(['ok' => false, 'error' => 'unknown action'], 400);
} catch (Throwable $e) {
    error_log('[cbm-api] ' . $e->getMessage());
    out(['ok' => false, 'error' => 'server error'], 500);
}
