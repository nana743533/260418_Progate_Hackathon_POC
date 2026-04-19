import * as cdk from "aws-cdk-lib";
import * as appsync from "aws-cdk-lib/aws-appsync";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as ecsPatterns from "aws-cdk-lib/aws-ecs-patterns";
import * as ivs from "aws-cdk-lib/aws-ivs";
import { Construct } from "constructs";
import * as path from "path";

export class CommentOverlayStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const api = new appsync.GraphqlApi(this, "CommentApi", {
      name: "comment-overlay-api",
      definition: appsync.Definition.fromFile(
        path.join(__dirname, "../graphql/schema.graphql")
      ),
      authorizationConfig: {
        defaultAuthorization: {
          authorizationType: appsync.AuthorizationType.API_KEY,
          apiKeyConfig: {
            expires: cdk.Expiration.after(cdk.Duration.days(365)),
          },
        },
      },
    });

    const noneDs = api.addNoneDataSource("NoneDataSource");

    noneDs.createResolver("SendCommentResolver", {
      typeName: "Mutation",
      fieldName: "sendComment",
      requestMappingTemplate: appsync.MappingTemplate.fromString(`
        {
          "version": "2017-02-28",
          "payload": {
            "id": "$util.autoId()",
            "content": $util.toJson($ctx.args.content),
            "color": $util.toJson($ctx.args.color),
            "createdAt": "$util.time.nowISO8601()"
          }
        }
      `),
      responseMappingTemplate: appsync.MappingTemplate.fromString(
        "$util.toJson($ctx.result)"
      ),
    });

    const channel = new ivs.CfnChannel(this, "LiveChannel", {
      name: "comment-overlay-channel",
      latencyMode: "LOW",
      type: "BASIC",
    });

    const vpc = ec2.Vpc.fromLookup(this, "DefaultVpc", { isDefault: true });

    const cluster = new ecs.Cluster(this, "FrontendCluster", { vpc });

    const repo = ecr.Repository.fromRepositoryName(
      this,
      "FrontendRepo",
      "comment-overlay-frontend"
    );

    const fargateService =
      new ecsPatterns.ApplicationLoadBalancedFargateService(
        this,
        "FrontendService",
        {
          cluster,
          taskImageOptions: {
            image: ecs.ContainerImage.fromEcrRepository(repo, "latest"),
            containerPort: 3000,
          },
          publicLoadBalancer: true,
          assignPublicIp: true,
          cpu: 256,
          memoryLimitMiB: 512,
          desiredCount: 1,
        }
      );

    fargateService.targetGroup.configureHealthCheck({
      path: "/",
    });

    new cdk.CfnOutput(this, "FrontendUrl", {
      value: `http://${fargateService.loadBalancer.loadBalancerDnsName}`,
    });

    new cdk.CfnOutput(this, "GraphQLEndpoint", {
      value: api.graphqlUrl,
    });
    new cdk.CfnOutput(this, "GraphQLApiKey", {
      value: api.apiKey!,
    });
    new cdk.CfnOutput(this, "IvsIngestEndpoint", {
      value: cdk.Fn.join("", [
        "rtmps://",
        channel.attrIngestEndpoint,
        ":443/app/",
      ]),
    });
    new cdk.CfnOutput(this, "IvsPlaybackUrl", {
      value: channel.attrPlaybackUrl,
    });
  }
}
