const expectedBranchId = 'br-falling-bar-bhl5agnr';
const expectedDatabaseHost = 'ep-withered-butterfly-bha4tl8z.c-10.eu-central-1.aws.neon.tech';
const expectedDatabaseName = 'wedlumi';

export function assertIsolatedTestDatabaseTarget(connections) {
  if (process.env.WEDLUMI_TEST_BRANCH_ID !== expectedBranchId) {
    throw new Error('WEDLUMI_TEST_BRANCH_ID must match the verified isolated Neon test branch.');
  }

  return connections.map(([envName, connectionString, expectedRole]) => {
    let url;
    try {
      url = new URL(connectionString);
    } catch {
      throw new Error(`${envName} must be a valid PostgreSQL connection URL.`);
    }

    if (!['postgres:', 'postgresql:'].includes(url.protocol)
      || url.hostname !== expectedDatabaseHost
      || decodeURIComponent(url.username) !== expectedRole
      || decodeURIComponent(url.pathname.slice(1)) !== expectedDatabaseName
      || url.searchParams.get('sslmode') !== 'require') {
      throw new Error(`${envName} does not match the pinned isolated Neon test endpoint and role.`);
    }

    return { envName, url };
  });
}
