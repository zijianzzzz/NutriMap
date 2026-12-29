var express = require('express');
var bodyParser = require('body-parser');
var mysql = require('mysql2');
var path = require('path');
const { parseOrigin, rankStores } = require('../shared/distance');
// Configure an isolated development database. Never commit database credentials.
for (const key of ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']) {
    if (!process.env[key]) throw new Error('Missing required environment variable: ' + key);
}
var connection = mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

var SEARCH_STORES_BASIC_SQL = `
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
END
`;

var SEARCH_STORES_BY_NUTRITION_SQL = `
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
END
`;

function recreateProcedure(name, sql, callback) {
    connection.query(`DROP PROCEDURE IF EXISTS ${name}`, function(dropErr) {
        if (dropErr) return callback(dropErr);
        connection.query(sql, callback);
    });
}

function ensureStoredProcedures() {
    recreateProcedure('SearchStoresBasic', SEARCH_STORES_BASIC_SQL, function(basicErr) {
        if (basicErr) {
            console.error('Failed to create SearchStoresBasic:', basicErr.message);
            return;
        }

        recreateProcedure('SearchStoresByNutrition', SEARCH_STORES_BY_NUTRITION_SQL, function(nutritionErr) {
            if (nutritionErr) {
                console.error('Failed to create SearchStoresByNutrition:', nutritionErr.message);
                return;
            }

            console.log('Search stored procedures are ready.');
        });
    });
}

connection.connect(function(err) {
    if (err) {
        console.error('Database connection failed:', err.message);
        return;
    }
    console.log('Connected to MySQL.');
    ensureStoredProcedures();
});


var app = express();


app.set('views', __dirname);
app.set('view engine', 'ejs');

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

function parseOptionalNumber(value) {
    if (value === undefined || value === null || value === '') {
        return null;
    }

    var parsed = Number(value);
    return Number.isNaN(parsed) ? null : parsed;
}

function buildBaseNutrientFilters(query) {
    return {
        carbs_g: {
            min: parseOptionalNumber(query.carbs_min),
            max: parseOptionalNumber(query.carbs_max)
        },
        sugar_g: {
            min: parseOptionalNumber(query.sugar_min),
            max: parseOptionalNumber(query.sugar_max)
        },
        fiber_g: {
            min: parseOptionalNumber(query.fiber_min),
            max: parseOptionalNumber(query.fiber_max)
        },
        sodium_mg: {
            min: parseOptionalNumber(query.sodium_min),
            max: parseOptionalNumber(query.sodium_max)
        },
        saturated_fat_g: {
            min: parseOptionalNumber(query.saturated_fat_min),
            max: parseOptionalNumber(query.saturated_fat_max)
        }
    };
}

function applyDiseaseRulesToFilters(filters, rules) {
    rules.forEach(function(rule) {
        if (!filters[rule.nutrient_target]) {
            filters[rule.nutrient_target] = { min: null, max: null };
        }

        var threshold = Number(rule.nutrient_threshold);
        if (rule.limit_type === 'MIN') {
            filters[rule.nutrient_target].min = filters[rule.nutrient_target].min === null
                ? threshold
                : Math.max(filters[rule.nutrient_target].min, threshold);
        }

        if (rule.limit_type === 'MAX') {
            filters[rule.nutrient_target].max = filters[rule.nutrient_target].max === null
                ? threshold
                : Math.min(filters[rule.nutrient_target].max, threshold);
        }
    });
}

function buildNutrientSql(filters, params) {
    var nutrientConditions = [];

    Object.keys(filters).forEach(function(columnName) {
        if (filters[columnName].min !== null) {
            nutrientConditions.push(`pn.${columnName} >= ?`);
            params.push(filters[columnName].min);
        }

        if (filters[columnName].max !== null) {
            nutrientConditions.push(`pn.${columnName} <= ?`);
            params.push(filters[columnName].max);
        }
    });

    return nutrientConditions;
}

function hasInvalidNutrientRange(filters) {
    return Object.keys(filters).some(function(columnName) {
        var filter = filters[columnName];
        return filter.min !== null && filter.max !== null && filter.min > filter.max;
    });
}

function getMergedNutrientFilters(query, callback) {
    var filters = buildBaseNutrientFilters(query);

    if (!query.user_id) {
        return callback(null, filters);
    }

    var sql = `
        SELECT dr.nutrient_target, dr.limit_type, dr.nutrient_threshold
        FROM UserDisease ud
        JOIN DiseaseRule dr ON ud.disease_id = dr.disease_id
        WHERE ud.user_id = ?
    `;

    connection.query(sql, [query.user_id], function(err, rules) {
        if (err) return callback(err);

        applyDiseaseRulesToFilters(filters, rules);
        callback(null, filters);
    });
}

function getStoreSearchProcedureParams(query) {
    return [
        query.search || null,
        query.city || null,
        query.state || null,
        query.zip_code || null,
        query.user_id ? Number(query.user_id) : null,
        parseOptionalNumber(query.carbs_min),
        parseOptionalNumber(query.carbs_max),
        parseOptionalNumber(query.sugar_min),
        parseOptionalNumber(query.sugar_max),
        parseOptionalNumber(query.fiber_min),
        parseOptionalNumber(query.fiber_max),
        parseOptionalNumber(query.sodium_min),
        parseOptionalNumber(query.sodium_max),
        parseOptionalNumber(query.saturated_fat_min),
        parseOptionalNumber(query.saturated_fat_max)
    ];
}

app.get('/', function(req, res) {
  res.render('index', { title: 'NutriMap - Store Search' });
});

app.get('/success', function(req, res) {
      res.send({'message': 'Success!'});
});


function searchStores(req, res) {
    // The UI sends the origin in a JSON body to keep profile coordinates out of URLs.
    const query = req.method === 'GET' ? req.query : req.body;
    if (!query || Array.isArray(query) || Object.values(query).some(value =>
        value != null && typeof value !== 'string' && typeof value !== 'number')) {
        return res.status(400).json({ message: 'Each search field must be a single value.' });
    }
    let origin;
    try {
        origin = parseOrigin(query.latitude, query.longitude);
    } catch (err) {
        return res.status(400).json({ message: err.message });
    }
    // The first four arguments are shared. A user or any nutrient bound
    // (including zero) selects the nutrition procedure.
    const allParams = getStoreSearchProcedureParams(query);
    const withNutrition = allParams.slice(4).some(value => value !== null);
    const params = withNutrition ? allParams : allParams.slice(0, 4);
    const procedure = withNutrition ? 'SearchStoresByNutrition' : 'SearchStoresBasic';
    const sql = `CALL ${procedure}(${params.map(() => '?').join(', ')})`;

    connection.query(sql, params, function(err, results) {
        if (err) return res.status(500).send(err);
        res.json(rankStores(results[0] || [], origin));
    });
}

app.get('/api/stores', searchStores);
app.post('/api/stores/search', searchStores);


app.get('/api/stores/names', function(req, res) {
    connection.query('SELECT store_name FROM Store', function(err, results) {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});


app.get('/api/store-products', function(req, res) {
    getMergedNutrientFilters(req.query, function(filterErr, filters) {
        if (filterErr) return res.status(500).send(filterErr);
        if (hasInvalidNutrientRange(filters)) return res.json([]);

        var storeId = req.query.store_id;
        var sql = `
            SELECT sp.fdc_id, pn.food_name, pn.carbs_g, pn.sugar_g, pn.fiber_g, pn.sodium_mg, pn.saturated_fat_g
            FROM StoreProduct sp
            JOIN ProductNutrient pn ON sp.fdc_id = pn.fdc_id
            WHERE sp.store_id = ?`;
        var params = [storeId];
        var nutrientConditions = buildNutrientSql(filters, params);

        if (nutrientConditions.length > 0) {
            sql += ` AND ${nutrientConditions.join(' AND ')}`;
        }

        connection.query(sql, params, function(err, results) {
            if (err) return res.status(500).send(err);
            res.json(results);
        });
    });
});


// The course UI used a hardcoded browser-side password. Keep it server-side.
function requireCatalogEditor(req, res, next) {
    if (!process.env.CATALOG_EDIT_KEY || req.get('X-Catalog-Key') !== process.env.CATALOG_EDIT_KEY) {
        return res.status(403).json({ message: 'Catalog editing is disabled or the edit key is invalid.' });
    }
    next();
}

app.put('/api/store-products/:store_id/:fdc_id', requireCatalogEditor, function(req, res) {
    var { store_id, fdc_id } = req.params;
    var sql = 'REPLACE INTO StoreProduct (store_id, fdc_id) VALUES (?, ?)';
    connection.query(sql, [store_id, fdc_id], function(err, result) {
        if (err) return res.status(500).send(err);
        res.send({ message: 'Store product updated successfully' });
    });
});


app.delete('/api/store-products/:store_id/:fdc_id', requireCatalogEditor, function(req, res) {
    var { store_id, fdc_id } = req.params;
    var sql = 'DELETE FROM StoreProduct WHERE store_id = ? AND fdc_id = ?';
    connection.query(sql, [store_id, fdc_id], function(err, result) {
        if (err) return res.status(500).send(err);
        res.send({ message: 'Store product deleted successfully' });
    });
});



app.post('/mark', function(req, res) {
  var netid = req.body.netid;
  var sql = 'INSERT INTO attendance (netid, present) VALUES (?, 1)';
  connection.query(sql, [netid], function(err, result) {
    if (err) return res.status(500).send(err);
    res.redirect('/success');
  });
});

app.get('/api/users', function(req, res) {
    var email = req.query.email;

    if (!email) {
        return res.status(400).send({ message: 'email is required' });
    }

    var sql = 'SELECT user_id, name, email, location_latitude, location_longitude FROM User WHERE email = ?';

    connection.query(sql, [email], function(err, results) {
        if (err) return res.status(500).send(err);

        if (results.length === 0) {
            return res.send({ exists: false });
        }

        res.send({
            exists: true,
            user: results[0]
        });
    });
});


app.post('/api/users', function(req, res) {
    var { name, email, password, location_latitude, location_longitude } = req.body;

    if (!name || !email || !password) {
        return res.status(400).send({ message: 'name, email, and password are required' });
    }
    let location;
    try {
        location = parseOrigin(location_latitude, location_longitude);
    } catch (err) {
        return res.status(400).json({ message: err.message });
    }

    connection.query('SELECT user_id FROM User WHERE email = ?', [email], function(err, existingUsers) {
        if (err) return res.status(500).send(err);

        if (existingUsers.length > 0) {
            return res.status(409).send({ message: 'An account with this email already exists' });
        }

        connection.query('SELECT COALESCE(MAX(user_id), 0) + 1 AS nextUserId FROM User', function(nextIdErr, idResults) {
            if (nextIdErr) return res.status(500).send(nextIdErr);

            var userId = idResults[0].nextUserId;
            var sql = `
                INSERT INTO User (user_id, name, email, location_latitude, location_longitude, password)
                VALUES (?, ?, ?, ?, ?, ?)
            `;

            connection.query(
                sql,
                [userId, name, email, location?.latitude ?? null, location?.longitude ?? null, password],
                function(insertErr) {
                    if (insertErr) return res.status(500).send(insertErr);

                    res.status(201).send({
                        message: 'User created successfully',
                        user: {
                            user_id: userId,
                            name: name,
                            email: email,
                            location_latitude: location?.latitude ?? null,
                            location_longitude: location?.longitude ?? null
                        }
                    });
                }
            );
        }
        );
    });
});

app.post('/api/login', function(req, res) {
    var { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).send({ message: 'email and password are required' });
    }

    var sql = `
        SELECT user_id, name, email, location_latitude, location_longitude
        FROM User
        WHERE email = ? AND password = ?
    `;

    connection.query(sql, [email, password], function(err, results) {
        if (err) return res.status(500).send(err);

        if (results.length === 0) {
            return res.status(401).send({ message: 'Invalid email or password' });
        }

        res.send({
            message: 'Login successful',
            user: results[0]
        });
    });
});

app.get('/api/diseases', function(req, res) {
    var sql = 'SELECT disease_id, disease_name FROM Disease ORDER BY disease_name';

    connection.query(sql, function(err, results) {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});

app.get('/api/users/:user_id/diseases', function(req, res) {
    var userId = req.params.user_id;
    var sql = `
        SELECT d.disease_id, d.disease_name
        FROM UserDisease ud
        JOIN Disease d ON ud.disease_id = d.disease_id
        WHERE ud.user_id = ?
        ORDER BY d.disease_name
    `;

    connection.query(sql, [userId], function(err, results) {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});

app.put('/api/users/:user_id/diseases', function(req, res) {
    var userId = parseInt(req.params.user_id, 10);
    var rawDiseaseIds = Array.isArray(req.body.disease_ids) ? req.body.disease_ids : [];

    var diseaseIds = rawDiseaseIds
        .map(function(id) { return parseInt(id, 10); })
        .filter(function(id) { return Number.isInteger(id) && id > 0; });

    diseaseIds = Array.from(new Set(diseaseIds));

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).send({ message: 'Invalid user id' });
    }

    function rollbackAndSend(err, message) {
        connection.rollback(function() {
            console.error(message, err);
            res.status(500).send({
                message: message,
                error: err && err.message ? err.message : String(err)
            });
        });
    }

    var ruleSummarySql = `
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
        ORDER BY dr.nutrient_target, dr.limit_type
    `;

    var ruleCoverageSql = `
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
          )
    `;

    connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED', function(isolationErr) {
        if (isolationErr) {
            return res.status(500).send({
                message: 'Failed to set transaction isolation level',
                error: isolationErr.message
            });
        }

        connection.beginTransaction(function(beginErr) {
            if (beginErr) {
                return res.status(500).send({
                    message: 'Failed to begin transaction',
                    error: beginErr.message
                });
            }

            connection.query('DELETE FROM UserDisease WHERE user_id = ?', [userId], function(deleteErr) {
                if (deleteErr) {
                    return rollbackAndSend(deleteErr, 'Failed to clear disease selections');
                }

                function finishTransaction() {
                    connection.query(ruleSummarySql, [userId], function(summaryErr, ruleSummary) {
                        if (summaryErr) {
                            return rollbackAndSend(summaryErr, 'Failed to summarize disease rules');
                        }

                        connection.query(ruleCoverageSql, [userId, userId], function(coverageErr, ruleCoverage) {
                            if (coverageErr) {
                                return rollbackAndSend(coverageErr, 'Failed to check disease rule coverage');
                            }

                            connection.commit(function(commitErr) {
                                if (commitErr) {
                                    return rollbackAndSend(commitErr, 'Failed to commit disease selections');
                                }

                                res.send({
                                    message: 'Diseases updated successfully',
                                    ruleSummary: ruleSummary,
                                    ruleCoverage: ruleCoverage
                                });
                            });
                        });
                    });
                }

                if (diseaseIds.length === 0) {
                    return finishTransaction();
                }

                var values = diseaseIds.map(function(diseaseId) {
                    return [userId, diseaseId];
                });

                connection.query(
                    'INSERT INTO UserDisease (user_id, disease_id) VALUES ?',
                    [values],
                    function(insertErr) {
                        if (insertErr) {
                            return rollbackAndSend(insertErr, 'Failed to save disease selections');
                        }

                        finishTransaction();
                    }
                );
            });
        });
    });
});

app.delete('/api/users/:user_id', function(req, res) {
    var userId = req.params.user_id;

    // Use a transaction to ensure both user and their disease selections are removed
    connection.beginTransaction(function(err) {
        if (err) return res.status(500).send(err);

        // Delete from UserDisease first (if no CASCADE constraint exists)
        connection.query('DELETE FROM UserDisease WHERE user_id = ?', [userId], function(err) {
            if (err) {
                return connection.rollback(function() { res.status(500).send(err); });
            }

            // Delete the User
            connection.query('DELETE FROM User WHERE user_id = ?', [userId], function(err) {
                if (err) {
                    return connection.rollback(function() { res.status(500).send(err); });
                }

                connection.commit(function(err) {
                    if (err) {
                        return connection.rollback(function() { res.status(500).send(err); });
                    }
                    res.send({ message: 'Account deleted successfully' });
                });
            });
        });
    });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, '127.0.0.1', function () {
    console.log('NutriMap is running on http://127.0.0.1:' + port);
});
