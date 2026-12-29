// Italian text search over "Guide" and "Document"; the fallback keeps an oversized text from blocking its save.

const SEPARATORS = './:\\-_@#|&=?<>()[]{}*`"~+,;%$!^';

module.exports.up = async (knex) => {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS unaccent');

  await knex.raw(`
    CREATE TEXT SEARCH CONFIGURATION planka_italian (COPY = italian);
    ALTER TEXT SEARCH CONFIGURATION planka_italian
      ALTER MAPPING FOR hword, hword_part, word WITH unaccent, italian_stem;

    CREATE TEXT SEARCH CONFIGURATION planka_exact (COPY = simple);
    ALTER TEXT SEARCH CONFIGURATION planka_exact
      ALTER MAPPING FOR hword, hword_part, word WITH unaccent, simple;

    CREATE FUNCTION planka_search_text(value text) RETURNS text
      LANGUAGE sql IMMUTABLE PARALLEL SAFE
      AS $$ SELECT translate(coalesce(value, ''), '${SEPARATORS}', repeat(' ', ${SEPARATORS.length})) $$;

    CREATE FUNCTION planka_search_vector(title text, body text) RETURNS tsvector
      LANGUAGE plpgsql IMMUTABLE PARALLEL SAFE
      SET search_path FROM CURRENT
      AS $$
      DECLARE
        head text := planka_search_text(title);
        rest text := planka_search_text(
          regexp_replace(coalesce(body, ''), 'data:[^;,[:space:]]+;base64,[A-Za-z0-9+/=]+', '', 'g')
        );
        size integer := 200000;
      BEGIN
        LOOP
          BEGIN
            RETURN setweight(to_tsvector('planka_italian', head), 'A')
              || setweight(to_tsvector('planka_exact', head), 'A')
              || to_tsvector('planka_italian', left(rest, size))
              || to_tsvector('planka_exact', left(rest, size));
          EXCEPTION WHEN program_limit_exceeded THEN
            size := size / 4;
          END;
        END LOOP;
      END
      $$;

    ALTER TABLE guide_page ADD COLUMN search_vector tsvector
      GENERATED ALWAYS AS (planka_search_vector(title, content)) STORED;
    ALTER TABLE document_node ADD COLUMN search_vector tsvector
      GENERATED ALWAYS AS (planka_search_vector(name, content)) STORED;

    CREATE INDEX guide_page_search_vector_index ON guide_page USING gin (search_vector);
    CREATE INDEX document_node_search_vector_index ON document_node USING gin (search_vector);
  `);
};

module.exports.down = (knex) =>
  knex.raw(`
    ALTER TABLE document_node DROP COLUMN search_vector;
    ALTER TABLE guide_page DROP COLUMN search_vector;
    DROP FUNCTION planka_search_vector(text, text);
    DROP FUNCTION planka_search_text(text);
    DROP TEXT SEARCH CONFIGURATION planka_exact;
    DROP TEXT SEARCH CONFIGURATION planka_italian;
  `);
