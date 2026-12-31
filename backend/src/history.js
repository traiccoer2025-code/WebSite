// SQL column listing a member's roles, oldest first. Use in queries "FROM members".
export const HISTORY = `(SELECT coalesce(json_agg(json_build_object('id',h.id,'role',h.role,'from',h.from_date,'to',h.to_date) ORDER BY h.from_date,h.id),'[]')
  FROM role_history h WHERE h.member_id=members.id) AS history`;
