import type { AxiosResponse } from "axios";
import { BaseService } from "./base-service";
import type {
  CreateUserRequest,
  CreateUserResponse,
  LoginUserRequest,
  LoginUserResponse,
} from "../model/user/user";

export class UserService extends BaseService {
  public createUser = async (request: CreateUserRequest) => {
    console.log("user request ", request);
    // Added /api prefix so Nginx can catch this request
    console.log("Full URL:", "/api/CreateUser"); 
    
    const response: AxiosResponse<CreateUserResponse> = await this.axios().post(
      "/api/CreateUser",
      request // Most Axios setups don't need JSON.stringify if headers are set
    );
    return response.data;
  };

  public Login = async (request: LoginUserRequest) => {
    console.log("user login request ", request);
    // Added /api prefix to match your Nginx location block
    console.log("Full URL:", "/api/Login");

    const response: AxiosResponse<LoginUserResponse> = await this.axios().post(
      "/api/Login",
      request
    );
    console.log("user login ", response.data)
    return response.data;
  };
}