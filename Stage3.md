\d tasks


EXPLAIN ANALYZE
SELECT t.id, t.title
FROM tasks t
LEFT JOIN categories c ON c.id = t.category_id
WHERE t.user_id = (SELECT id FROM users WHERE email = 'alice@example.com')
ORDER BY t.due_at NULLS LAST, t.priority DESC, t.created_at;


BEGIN;
DROP INDEX tasks_user_due_idx;
DROP INDEX tasks_category_user_idx;
-- run the same EXPLAIN ANALYZE again
ROLLBACK;


