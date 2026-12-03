import type { AxiosResponse } from "axios";
import type {
  CreateTaskRequest,
  CreateTaskResponse,
  DeleteTaskRequest,
  GetTasksRequest,
  GetTasksResponse,
} from "../model/task/task";
import { BaseService } from "./base-service";

export class TaskService extends BaseService {
  public createTask = async (request: CreateTaskRequest) => {
    console.log("create task request ", request);
    console.log("Full URL:", "/api/CreateTask"); // Added /api
    const response: AxiosResponse<CreateTaskResponse> = await this.axios().post(
      "/api/CreateTask",
      request
    );
    return response.data;
  };

  public getTasks = async (request: GetTasksRequest) => {
    console.log("get task request ", request);
    console.log("Full URL:", "/api/GetTask"); // Added /api
    const response: AxiosResponse<GetTasksResponse> = await this.axios().get(
      "/api/GetTask",
      { params: request }
    );
    console.log("get task ", response.data);
    return response.data;
  };

  public updateTask = async (request: CreateTaskRequest) => {
    console.log("update task request ", request);
    console.log("Full URL:", "/api/UpdateTask"); // Added /api
    const response: AxiosResponse<CreateTaskResponse> = await this.axios().post(
      "/api/UpdateTask",
      request
    );
    return response.data;
  };

  public deleteTask = async (request: DeleteTaskRequest) => {
    console.log("delete task request ", request);
    console.log("Full URL:", "/api/DeleteTask"); // Added /api
    const response: AxiosResponse<CreateTaskResponse> = await this.axios().post(
      "/api/DeleteTask",
      request
    );
    return response.data;
  };
}