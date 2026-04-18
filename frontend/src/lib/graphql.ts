export const sendComment = /* GraphQL */ `
  mutation SendComment($content: String!, $color: String) {
    sendComment(content: $content, color: $color) {
      id
      content
      color
      createdAt
    }
  }
`;

export const onComment = /* GraphQL */ `
  subscription OnComment {
    onComment {
      id
      content
      color
      createdAt
    }
  }
`;
