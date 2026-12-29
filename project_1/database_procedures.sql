DROP PROCEDURE IF EXISTS SearchStoresBasic;
DROP PROCEDURE IF EXISTS SearchStoresByNutrition;

CREATE PROCEDURE SearchStoresBasic(
    IN p_search VARCHAR(255),
    IN p_city VARCHAR(255),
    IN p_state VARCHAR(255),
    IN p_zip_code VARCHAR(20)
)
BEGIN
    SELECT DISTINCT s.*
    FROM Store s
    WHERE (p_search IS NULL OR p_search = '' OR s.store_name LIKE CONCAT('%', p_search, '%'))
      AND (p_city IS NULL OR p_city = '' OR s.city = p_city)
      AND (p_state IS NULL OR p_state = '' OR s.state = p_state)
      AND (p_zip_code IS NULL OR p_zip_code = '' OR s.zip_code = p_zip_code)
    ORDER BY s.store_name;
END;

CREATE PROCEDURE SearchStoresByNutrition(
    IN p_search VARCHAR(255),
    IN p_city VARCHAR(255),
    IN p_state VARCHAR(255),
    IN p_zip_code VARCHAR(20),
    IN p_user_id INT,
    IN p_carbs_min DECIMAL(10,2),
    IN p_carbs_max DECIMAL(10,2),
    IN p_sugar_min DECIMAL(10,2),
    IN p_sugar_max DECIMAL(10,2),
    IN p_fiber_min DECIMAL(10,2),
    IN p_fiber_max DECIMAL(10,2),
    IN p_sodium_min DECIMAL(10,2),
    IN p_sodium_max DECIMAL(10,2),
    IN p_saturated_fat_min DECIMAL(10,2),
    IN p_saturated_fat_max DECIMAL(10,2)
)
BEGIN
    DECLARE v_fiber_min DECIMAL(10,2) DEFAULT p_fiber_min;
    DECLARE v_fiber_max DECIMAL(10,2) DEFAULT p_fiber_max;
    DECLARE v_sugar_min DECIMAL(10,2) DEFAULT p_sugar_min;
    DECLARE v_sugar_max DECIMAL(10,2) DEFAULT p_sugar_max;
    DECLARE v_sodium_min DECIMAL(10,2) DEFAULT p_sodium_min;
    DECLARE v_sodium_max DECIMAL(10,2) DEFAULT p_sodium_max;
    DECLARE v_satfat_min DECIMAL(10,2) DEFAULT p_saturated_fat_min;
    DECLARE v_satfat_max DECIMAL(10,2) DEFAULT p_saturated_fat_max;
    DECLARE v_carbs_min DECIMAL(10,2) DEFAULT p_carbs_min;
    DECLARE v_carbs_max DECIMAL(10,2) DEFAULT p_carbs_max;

    IF p_user_id IS NOT NULL THEN
        SELECT COALESCE(MAX(dr.nutrient_threshold), v_fiber_min)
        INTO v_fiber_min
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'fiber_g'
          AND dr.limit_type = 'MIN'
          AND (v_fiber_min IS NULL OR dr.nutrient_threshold > v_fiber_min);

        SELECT COALESCE(MIN(dr.nutrient_threshold), v_fiber_max)
        INTO v_fiber_max
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'fiber_g'
          AND dr.limit_type = 'MAX'
          AND (v_fiber_max IS NULL OR dr.nutrient_threshold < v_fiber_max);

        SELECT COALESCE(MAX(dr.nutrient_threshold), v_sugar_min)
        INTO v_sugar_min
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'sugar_g'
          AND dr.limit_type = 'MIN'
          AND (v_sugar_min IS NULL OR dr.nutrient_threshold > v_sugar_min);

        SELECT COALESCE(MIN(dr.nutrient_threshold), v_sugar_max)
        INTO v_sugar_max
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'sugar_g'
          AND dr.limit_type = 'MAX'
          AND (v_sugar_max IS NULL OR dr.nutrient_threshold < v_sugar_max);

        SELECT COALESCE(MAX(dr.nutrient_threshold), v_sodium_min)
        INTO v_sodium_min
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'sodium_mg'
          AND dr.limit_type = 'MIN'
          AND (v_sodium_min IS NULL OR dr.nutrient_threshold > v_sodium_min);

        SELECT COALESCE(MIN(dr.nutrient_threshold), v_sodium_max)
        INTO v_sodium_max
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'sodium_mg'
          AND dr.limit_type = 'MAX'
          AND (v_sodium_max IS NULL OR dr.nutrient_threshold < v_sodium_max);

        SELECT COALESCE(MAX(dr.nutrient_threshold), v_satfat_min)
        INTO v_satfat_min
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'saturated_fat_g'
          AND dr.limit_type = 'MIN'
          AND (v_satfat_min IS NULL OR dr.nutrient_threshold > v_satfat_min);

        SELECT COALESCE(MIN(dr.nutrient_threshold), v_satfat_max)
        INTO v_satfat_max
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'saturated_fat_g'
          AND dr.limit_type = 'MAX'
          AND (v_satfat_max IS NULL OR dr.nutrient_threshold < v_satfat_max);

        SELECT COALESCE(MAX(dr.nutrient_threshold), v_carbs_min)
        INTO v_carbs_min
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'carbs_g'
          AND dr.limit_type = 'MIN'
          AND (v_carbs_min IS NULL OR dr.nutrient_threshold > v_carbs_min);

        SELECT COALESCE(MIN(dr.nutrient_threshold), v_carbs_max)
        INTO v_carbs_max
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = p_user_id
          AND dr.nutrient_target = 'carbs_g'
          AND dr.limit_type = 'MAX'
          AND (v_carbs_max IS NULL OR dr.nutrient_threshold < v_carbs_max);
    END IF;

    SELECT
        s.store_id,
        s.store_name,
        s.address,
        s.city,
        s.state,
        s.zip_code,
        s.latitude,
        s.longitude,
        COUNT(*) AS matching_product_count
    FROM Store s
    JOIN StoreProduct sp ON s.store_id = sp.store_id
    JOIN ProductNutrient pn ON sp.fdc_id = pn.fdc_id
    WHERE (p_search IS NULL OR p_search = '' OR s.store_name LIKE CONCAT('%', p_search, '%'))
      AND (p_city IS NULL OR p_city = '' OR s.city = p_city)
      AND (p_state IS NULL OR p_state = '' OR s.state = p_state)
      AND (p_zip_code IS NULL OR p_zip_code = '' OR s.zip_code = p_zip_code)
      AND NOT (
          (v_carbs_min IS NOT NULL AND v_carbs_max IS NOT NULL AND v_carbs_min > v_carbs_max)
          OR (v_sugar_min IS NOT NULL AND v_sugar_max IS NOT NULL AND v_sugar_min > v_sugar_max)
          OR (v_fiber_min IS NOT NULL AND v_fiber_max IS NOT NULL AND v_fiber_min > v_fiber_max)
          OR (v_sodium_min IS NOT NULL AND v_sodium_max IS NOT NULL AND v_sodium_min > v_sodium_max)
          OR (v_satfat_min IS NOT NULL AND v_satfat_max IS NOT NULL AND v_satfat_min > v_satfat_max)
      )
      AND (v_carbs_min IS NULL OR pn.carbs_g >= v_carbs_min)
      AND (v_carbs_max IS NULL OR pn.carbs_g <= v_carbs_max)
      AND (v_sugar_min IS NULL OR pn.sugar_g >= v_sugar_min)
      AND (v_sugar_max IS NULL OR pn.sugar_g <= v_sugar_max)
      AND (v_fiber_min IS NULL OR pn.fiber_g >= v_fiber_min)
      AND (v_fiber_max IS NULL OR pn.fiber_g <= v_fiber_max)
      AND (v_sodium_min IS NULL OR pn.sodium_mg >= v_sodium_min)
      AND (v_sodium_max IS NULL OR pn.sodium_mg <= v_sodium_max)
      AND (v_satfat_min IS NULL OR pn.saturated_fat_g >= v_satfat_min)
      AND (v_satfat_max IS NULL OR pn.saturated_fat_g <= v_satfat_max)
    GROUP BY
        s.store_id, s.store_name, s.address, s.city, s.state, s.zip_code, s.latitude, s.longitude
    HAVING COUNT(*) > 0
    ORDER BY s.store_name;
END;
