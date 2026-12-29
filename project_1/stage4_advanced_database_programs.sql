CREATE TABLE IF NOT EXISTS UserDiseaseAudit (
    audit_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    disease_id INT NOT NULL,
    action_type ENUM('INSERT', 'DELETE') NOT NULL,
    has_rule TINYINT(1) NOT NULL DEFAULT 0,
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS trg_userdisease_after_insert;
DROP TRIGGER IF EXISTS trg_userdisease_after_delete;

DELIMITER //

CREATE TRIGGER trg_userdisease_after_insert
AFTER INSERT ON UserDisease
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1
        FROM DiseaseRule
        WHERE disease_id = NEW.disease_id
    ) THEN
        INSERT INTO UserDiseaseAudit (user_id, disease_id, action_type, has_rule)
        VALUES (NEW.user_id, NEW.disease_id, 'INSERT', 1);
    ELSE
        INSERT INTO UserDiseaseAudit (user_id, disease_id, action_type, has_rule)
        VALUES (NEW.user_id, NEW.disease_id, 'INSERT', 0);
    END IF;
END//

CREATE TRIGGER trg_userdisease_after_delete
AFTER DELETE ON UserDisease
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1
        FROM DiseaseRule
        WHERE disease_id = OLD.disease_id
    ) THEN
        INSERT INTO UserDiseaseAudit (user_id, disease_id, action_type, has_rule)
        VALUES (OLD.user_id, OLD.disease_id, 'DELETE', 1);
    ELSE
        INSERT INTO UserDiseaseAudit (user_id, disease_id, action_type, has_rule)
        VALUES (OLD.user_id, OLD.disease_id, 'DELETE', 0);
    END IF;
END//

DELIMITER ;

-- Transaction used by PUT /api/users/:user_id/diseases

SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
START TRANSACTION;

DELETE FROM UserDisease
WHERE user_id = ?;

INSERT INTO UserDisease (user_id, disease_id)
VALUES (?, ?);

SELECT
    dr.nutrient_target,
    dr.limit_type,
    CASE
        WHEN UPPER(dr.limit_type) = 'MAX' THEN MIN(dr.nutrient_threshold)
        ELSE MAX(dr.nutrient_threshold)
    END AS threshold_value,
    COUNT(DISTINCT ud.disease_id) AS disease_count
FROM UserDisease ud
JOIN Disease d ON ud.disease_id = d.disease_id
JOIN DiseaseRule dr ON d.disease_id = dr.disease_id
WHERE ud.user_id = ?
GROUP BY dr.nutrient_target, dr.limit_type
ORDER BY dr.nutrient_target, dr.limit_type;

SELECT 'with_rules' AS rule_status, COUNT(DISTINCT ud.disease_id) AS disease_count
FROM UserDisease ud
WHERE ud.user_id = ?
  AND EXISTS (
      SELECT 1
      FROM DiseaseRule dr
      WHERE dr.disease_id = ud.disease_id
  )
UNION ALL
SELECT 'without_rules' AS rule_status, COUNT(DISTINCT ud.disease_id) AS disease_count
FROM UserDisease ud
WHERE ud.user_id = ?
  AND NOT EXISTS (
      SELECT 1
      FROM DiseaseRule dr
      WHERE dr.disease_id = ud.disease_id
  );

COMMIT;