# files.files

## Description

写真・ファイルの目録(中身は置き場の S3)。docs/domain/files

## Columns

| Name             | Type                     | Default         | Nullable | Children | Parents                                           | Comment                                                          |
| ---------------- | ------------------------ | --------------- | -------- | -------- | ------------------------------------------------- | ---------------------------------------------------------------- |
| id               | uuid                     |                 | false    |          |                                                   |                                                                  |
| tenant_id        | uuid                     |                 | false    |          | [organizations.tenants](organizations.tenants.md) |                                                                  |
| task_id          | uuid                     |                 | false    |          | [tasks.tasks](tasks.tasks.md)                     |                                                                  |
| uploaded_by      | uuid                     |                 | false    |          |                                                   | 上げた人(同じ組織の users。外部キーは張らない)                   |
| name             | text                     |                 | false    |          |                                                   |                                                                  |
| content_type     | text                     |                 | false    |          |                                                   |                                                                  |
| byte_size        | bigint                   |                 | false    |          |                                                   |                                                                  |
| stored_byte_size | bigint                   |                 | true     |          |                                                   |                                                                  |
| status           | text                     | 'pending'::text | false    |          |                                                   | pending(上げる準備)/ ready(確かめて書き直した)/ rejected(断った) |
| created_at       | timestamp with time zone | now()           | false    |          |                                                   |                                                                  |
| ready_at         | timestamp with time zone |                 | true     |          |                                                   |                                                                  |

## Constraints

| Name                                 | Type        | Definition                                                                                                               |
| ------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| files_byte_size_check                | CHECK       | CHECK (((byte_size >= 1) AND (byte_size <= 20971520)))                                                                   |
| files_byte_size_not_null             | n           | NOT NULL byte_size                                                                                                       |
| files_content_type_check             | CHECK       | CHECK ((content_type = ANY (ARRAY['image/jpeg'::text, 'image/png'::text, 'image/webp'::text, 'application/pdf'::text]))) |
| files_content_type_not_null          | n           | NOT NULL content_type                                                                                                    |
| files_created_at_not_null            | n           | NOT NULL created_at                                                                                                      |
| files_id_not_null                    | n           | NOT NULL id                                                                                                              |
| files_name_check                     | CHECK       | CHECK (((char_length(name) >= 1) AND (char_length(name) <= 200)))                                                        |
| files_name_not_null                  | n           | NOT NULL name                                                                                                            |
| files_status_check                   | CHECK       | CHECK ((status = ANY (ARRAY['pending'::text, 'ready'::text, 'rejected'::text])))                                         |
| files_status_not_null                | n           | NOT NULL status                                                                                                          |
| files_task_id_not_null               | n           | NOT NULL task_id                                                                                                         |
| files_tenant_id_not_null             | n           | NOT NULL tenant_id                                                                                                       |
| files_uploaded_by_not_null           | n           | NOT NULL uploaded_by                                                                                                     |
| files_task_fkey                      | FOREIGN KEY | FOREIGN KEY (task_id) REFERENCES tasks.tasks(id) ON DELETE CASCADE                                                       |
| files_tenant_id_tenants_tenant_id_fk | FOREIGN KEY | FOREIGN KEY (tenant_id) REFERENCES organizations.tenants(tenant_id)                                                      |
| files_pkey                           | PRIMARY KEY | PRIMARY KEY (id)                                                                                                         |

## Indexes

| Name                                      | Definition                                                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| files_pkey                                | CREATE UNIQUE INDEX files_pkey ON files.files USING btree (id)                                                         |
| files_tenant_id_task_id_created_at_id_idx | CREATE INDEX files_tenant_id_task_id_created_at_id_idx ON files.files USING btree (tenant_id, task_id, created_at, id) |

## Triggers

| Name                          | Definition                                                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| files_enqueue_object_deletion | CREATE TRIGGER files_enqueue_object_deletion AFTER DELETE ON files.files FOR EACH ROW EXECUTE FUNCTION files.enqueue_object_deletion() |

## Relations

![er](files.files.svg)

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
