import { z, type ZodType } from 'zod';
import { registeredRoutes, type RegisteredRoute } from './routeRegistry';

type JsonObject = Record<string, unknown>;

const toOpenApiSchema = (schema: ZodType): JsonObject =>
  z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    io: 'input',
    unrepresentable: 'any',
    override: ({ zodSchema, jsonSchema }) => {
      if (zodSchema._zod.def.type === 'date') Object.assign(jsonSchema, { type: 'string', format: 'date-time' });
    },
  }) as JsonObject;

const pathParameters = (path: string): JsonObject[] =>
  [...path.matchAll(/:(\w+)/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'string' },
  }));

const queryParameters = (schema?: ZodType): JsonObject[] => {
  if (!schema) return [];
  const { properties = {}, required = [] } = toOpenApiSchema(schema) as {
    properties?: JsonObject;
    required?: string[];
  };
  return Object.entries(properties).map(([name, propertySchema]) => ({
    name,
    in: 'query',
    required: required.includes(name),
    schema: propertySchema,
  }));
};

const requestBody = ({ body, upload }: RegisteredRoute): JsonObject | undefined => {
  if (upload) {
    const fileSchema = { type: 'object', properties: { file: { type: 'string', format: 'binary' } } };
    return { content: { 'multipart/form-data': { schema: fileSchema } } };
  }
  return body && { content: { 'application/json': { schema: toOpenApiSchema(body) } } };
};

const describeAccess = ({ access, eventPermission }: RegisteredRoute): string => {
  const roles = typeof access === 'string' ? access : access.join(', ');
  return `Access: ${roles}${eventPermission ? ` with ${eventPermission} permission on the event` : ''}`;
};

const toOperation = (route: RegisteredRoute): JsonObject => ({
  tags: [route.tag],
  summary: route.summary,
  description: describeAccess(route),
  security: route.access === 'PUBLIC' ? [] : [{ bearerAuth: [] }],
  parameters: [...pathParameters(route.path), ...queryParameters(route.query)],
  requestBody: requestBody(route),
  responses: { 200: { description: 'Success' }, default: { description: 'Error with code and message' } },
});

/** Builds the OpenAPI 3.0 document from the same definitions the router uses. */
export const buildOpenApiDocument = (): JsonObject => {
  const paths: Record<string, JsonObject> = {};
  registeredRoutes.forEach((route) => {
    const openApiPath = `/api${route.path.replace(/:(\w+)/g, '{$1}')}`;
    paths[openApiPath] = { ...paths[openApiPath], [route.method]: toOperation(route) };
  });
  return {
    openapi: '3.0.3',
    info: { title: 'EventCraft API', version: '1.0.0' },
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
    paths,
  };
};
