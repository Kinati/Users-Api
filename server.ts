import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import axios from 'axios';
import * as path from 'path';

const PROTO_PATH = path.join(__dirname, 'users.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const usersProto = grpc.loadPackageDefinition(packageDefinition).users as any;

// Manual conversion to google.protobuf.Struct format
function toValue(val: any): any {
  if (val === null) return { nullValue: 0 };
  if (typeof val === 'number') return { numberValue: val };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { boolValue: val };
  if (Array.isArray(val)) {
    return { listValue: { values: val.map(toValue) } };
  }
  if (typeof val === 'object') {
    return { structValue: toStruct(val) };
  }
  return { nullValue: 0 };
}

function toStruct(obj: any): any {
  const fields: any = {};
  for (const key in obj) {
    fields[key] = toValue(obj[key]);
  }
  return { fields };
}

const getSummarizedDepartments = async (call: any, callback: any) => {
  try {
    const { limit = 30, skip = 0 } = call.request;

    const url = new URL('https://dummyjson.com/users');
    if (limit > 0) url.searchParams.append('limit', limit.toString());
    if (skip > 0) url.searchParams.append('skip', skip.toString());

    const response = await axios.get(url.toString());
    const data = response.data as any;

    const summarizedDepartments = data.users.reduce((acc: any, user: any) => {
      const dept = user.company?.department;
      if (!dept) return acc;

      if (!acc[dept]) {
        acc[dept] = {
          male: 0,
          female: 0,
          ageRange: '',
          hair: {},
          addressUser: {}
        };
      }

      const summary = acc[dept];

      if (user.gender === 'male') summary.male += 1;
      if (user.gender === 'female') summary.female += 1;

      if (summary.ageRange === '') {
        summary.ageRange = `${user.age}-${user.age}`;
      } else {
        const parts = summary.ageRange.split('-');
        let min = parseInt(parts[0], 10);
        let max = parseInt(parts[1], 10);
        if (user.age < min) min = user.age;
        if (user.age > max) max = user.age;
        summary.ageRange = `${min}-${max}`;
      }

      if (user.hair?.color) {
        const color = user.hair.color;
        summary.hair[color] = (summary.hair[color] || 0) + 1;
      }

      if (user.address?.postalCode) {
        summary.addressUser[`${user.firstName}${user.lastName}`] = user.address.postalCode;
      }

      return acc;
    }, {});

    // Return the Struct directly
    callback(null, toStruct(summarizedDepartments));
  } catch (error: any) {
    console.error('Error fetching users:', error);
    callback({
      code: grpc.status.INTERNAL,
      details: 'Internal Server Error while fetching users',
    });
  }
};

const main = () => {
  const server = new grpc.Server();
  server.addService(usersProto.UserService.service, { GetSummarizedDepartments: getSummarizedDepartments });

  const port = '0.0.0.0:50051';
  server.bindAsync(port, grpc.ServerCredentials.createInsecure(), (err, _boundPort) => {
    if (err) {
      console.error(err);
      return;
    }
    console.log(`Server running at http://${port}`);
  });
};

main();
