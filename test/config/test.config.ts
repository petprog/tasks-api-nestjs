export const testConfig = {
  database: {
    type: 'postgres',
    host: 'localhost',
    port: 5432,
    username: 'postgres',
    password: 'postgres',
    database: 'tasks_e2e',
    synchronize: true,
    logging: false,
  },
  app: {
    messagePrefix: '',
    port: 3000,
    environment: 'test',
  },

  auth: {
    jwt: {
      secret: 'test_secret',
      expiresIn: '1m',
    },

    password: {
      saltRounds: 10,
    },
  },
};
