package com.truncgil.isg.testsupport;

import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.utility.DockerImageName;

/**
 * SeaweedFS with its S3 gateway and one access key, started the same way as in
 * infra/docker-compose.yml, so signed uploads are checked like in production.
 */
public class SeaweedContainer extends GenericContainer<SeaweedContainer> {

    public static final String ACCESS_KEY = "test-access-key";
    public static final String SECRET_KEY = "test-secret-key";
    private static final int S3_PORT = 8333;

    public SeaweedContainer() {
        super(DockerImageName.parse("chrislusf/seaweedfs:4.56"));
        withCreateContainerCmdModifier(cmd -> cmd.withEntrypoint("/bin/sh"));
        withCommand("-c", """
                mkdir -p /etc/seaweedfs
                cat > /etc/seaweedfs/s3.json <<EOF
                {"identities":[{"name":"test","credentials":[{"accessKey":"%s","secretKey":"%s"}],\
                "actions":["Admin","Read","Write","List","Tagging"]}]}
                EOF
                exec weed server -dir=/data -ip.bind=0.0.0.0 -s3 -s3.port=8333 \
                -s3.config=/etc/seaweedfs/s3.json""".formatted(ACCESS_KEY, SECRET_KEY));
        withExposedPorts(S3_PORT);
        waitingFor(Wait.forHttp("/").forPort(S3_PORT).forStatusCodeMatching(code -> code < 500));
    }

    public String endpoint() {
        return "http://" + getHost() + ":" + getMappedPort(S3_PORT);
    }
}
