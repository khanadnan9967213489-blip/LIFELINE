<?php
/**
 * LifeLine — MySQL connection settings.
 *
 * XAMPP/WAMP defaults work out of the box (user "root", empty password).
 * For cPanel/production hosting, update these four constants.
 */
const DB_HOST = 'localhost';
const DB_NAME = 'lifeline';
const DB_USER = 'root';
const DB_PASS = '';

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]
        );
    }
    return $pdo;
}
