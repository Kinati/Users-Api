import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import * as path from 'path';

const PROTO_PATH = path.join(__dirname, 'users.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
  json: true,
});

const usersProto = grpc.loadPackageDefinition(packageDefinition).users as any;

const main = () => {
  const target = 'localhost:50051';
  const client = new usersProto.UserService(target, grpc.credentials.createInsecure());

  const request = { limit: 30, skip: 0 };
  
  console.log(`Calling GetSummarizedDepartments on ${target} with request:`, request);
  
  client.GetSummarizedDepartments(request, (err: any, response: any) => {
    if (err) {
      console.error('Error calling GetSummarizedDepartments:', err);
      return;
    }
    
    console.log('GetSummarizedDepartments Response:', JSON.stringify(response, null, 2));
  });
};

main();
