# organizations.scim_tokens

## Description

SCIM の鍵(docs/specs/0056-sso-scim-ip-audit-export.md の段2)。情シスの道具が人を作る・止めるのに使う。鍵そのものは持たない(SHA-256 だけ)。鍵から組織を引くのは auth_find_scim_token 関数だけ。生きている鍵は1組織 2つまで

## Columns

| Name         | Type                     | Default | Nullable | Children | Parents                                                                                         | Comment                                      |
| ------------ | ------------------------ | ------- | -------- | -------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------- |
| id           | uuid                     |         | false    |          |                                                                                                 |                                              |
| tenant_id    | uuid                     |         | false    |          | [organizations.tenants](organizations.tenants.md) [organizations.users](organizations.users.md) |                                              |
| token_hash   | text                     |         | false    |          |                                                                                                 | 鍵の SHA-256(16進)。全体で一意               |
| created_at   | timestamp with time zone | now()   | false    |          |                                                                                                 |                                              |
| created_by   | uuid                     |         | false    |          | [organizations.users](organizations.users.md)                                                   |                                              |
| last_used_at | timestamp with time zone |         | true     |          |                                                                                                 | 情シスの道具が最後に使った時刻               |
| revoked_at   | timestamp with time zone |         | true     |          |                                                                                                 | 取り消した時刻(戻らない。取り消した鍵は 401) |
| revoked_by   | uuid                     |         | true     |          | [organizations.users](organizations.users.md)                                                   |                                              |

## Constraints

| Name                                       | Type        | Definition                                                                        |
| ------------------------------------------ | ----------- | --------------------------------------------------------------------------------- |
| scim_tokens_created_at_not_null            | n           | NOT NULL created_at                                                               |
| scim_tokens_created_by_not_null            | n           | NOT NULL created_by                                                               |
| scim_tokens_id_not_null                    | n           | NOT NULL id                                                                       |
| scim_tokens_tenant_id_not_null             | n           | NOT NULL tenant_id                                                                |
| scim_tokens_token_hash_not_null            | n           | NOT NULL token_hash                                                               |
| scim_tokens_tenant_id_tenants_tenant_id_fk | FOREIGN KEY | FOREIGN KEY (tenant_id) REFERENCES organizations.tenants(tenant_id)               |
| scim_tokens_created_by_fkey                | FOREIGN KEY | FOREIGN KEY (tenant_id, created_by) REFERENCES organizations.users(tenant_id, id) |
| scim_tokens_revoked_by_fkey                | FOREIGN KEY | FOREIGN KEY (tenant_id, revoked_by) REFERENCES organizations.users(tenant_id, id) |
| scim_tokens_pkey                           | PRIMARY KEY | PRIMARY KEY (id)                                                                  |
| scim_tokens_tenant_id_id_key               | UNIQUE      | UNIQUE (tenant_id, id)                                                            |

## Indexes

| Name                         | Definition                                                                                                |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| scim_tokens_pkey             | CREATE UNIQUE INDEX scim_tokens_pkey ON organizations.scim_tokens USING btree (id)                        |
| scim_tokens_tenant_id_id_key | CREATE UNIQUE INDEX scim_tokens_tenant_id_id_key ON organizations.scim_tokens USING btree (tenant_id, id) |
| scim_tokens_token_hash_key   | CREATE UNIQUE INDEX scim_tokens_token_hash_key ON organizations.scim_tokens USING btree (token_hash)      |
| scim_tokens_tenant_idx       | CREATE INDEX scim_tokens_tenant_idx ON organizations.scim_tokens USING btree (tenant_id)                  |

## Relations

![er](organizations.scim_tokens.svg)

---

> Generated by [tbls](https://github.com/k1LoW/tbls)
