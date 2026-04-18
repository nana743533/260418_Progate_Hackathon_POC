import { Amplify } from "aws-amplify";

export function configureAmplify() {
  Amplify.configure({
    API: {
      GraphQL: {
        endpoint: process.env.NEXT_PUBLIC_APPSYNC_ENDPOINT!,
        region: process.env.NEXT_PUBLIC_AWS_REGION ?? "ap-northeast-1",
        defaultAuthMode: "apiKey",
        apiKey: process.env.NEXT_PUBLIC_APPSYNC_API_KEY!,
      },
    },
  });
}
