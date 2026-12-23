declare module 'express-mysql-session' {
  const MySQLStoreFactory: (
    session: unknown
  ) => new (options: Record<string, unknown>, connection?: unknown) => import('express-session').Store;
  export default MySQLStoreFactory;
}
