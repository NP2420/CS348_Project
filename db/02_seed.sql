INSERT INTO users (name, email, password_hash)
VALUES
    ('John Smith', 'john@example.com', 'hashed_password_1'),
    ('Jane Doe', 'jane@example.com', 'hashed_password_2');

INSERT INTO forms (user_id, title)
SELECT user_id, 'Hello World'
FROM users
WHERE email = 'john@example.com';

INSERT INTO forms (user_id, title)
SELECT user_id, 'New Form'
FROM users
WHERE email = 'john@example.com';

INSERT INTO forms (user_id, title)
SELECT user_id, 'Other Form'
FROM users
WHERE email = 'jane@example.com';