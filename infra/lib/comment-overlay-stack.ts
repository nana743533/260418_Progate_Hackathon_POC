import * as cdk from "aws-cdk-lib";
import * as appsync from "aws-cdk-lib/aws-appsync";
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

    const streamKey = new ivs.CfnStreamKey(this, "LiveStreamKey", {
      channelArn: channel.attrArn,
    });

    new cdk.CfnOutput(this, "GraphQLEndpoint", {
      value: api.graphqlUrl,
    });
    new cdk.CfnOutput(this, "GraphQLApiKey", {
      value: api.apiKey!,
    });
    new cdk.CfnOutput(this, "IvsIngestEndpoint", {
      value: cdk.Fn.join("", ["rtmps://", channel.attrIngestEndpoint, ":443/app/"]),
    });
    new cdk.CfnOutput(this, "IvsPlaybackUrl", {
      value: channel.attrPlaybackUrl,
    });
    new cdk.CfnOutput(this, "IvsStreamKeyValue", {
      value: streamKey.attrValue,
    });
  }
}
