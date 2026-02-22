# 任务管理后端系统

基于 Node.js + Express 构建的任务管理后端 API 系统，支持任务、用户和项目管理功能。使用文件存储数据，无需数据库依赖。

## 功能特性

### 📋 任务管理
- 创建、查询、更新、删除任务
- 支持任务状态：待办、进行中、已完成
- 支持优先级：低、中、高、紧急
- 任务分配给用户
- 任务标签和到期日期
- 批量更新任务状态
- 任务统计信息

### 👥 用户管理
- 用户注册和信息管理
- 支持角色：管理员、经理、普通用户
- 用户状态管理：活跃、非活跃、暂停
- 部门分组
- 用户统计信息

### 🗂️ 项目管理
- 创建和管理项目
- 项目状态：规划中、进行中、暂停、已完成、已取消
- 项目优先级和预算管理
- 项目成员管理
- 项目进度跟踪
- 项目统计信息

## API 接口

### 任务接口 (/api/tasks)
```
GET    /api/tasks           # 获取任务列表（支持过滤和分页）
GET    /api/tasks/:id       # 获取指定任务
POST   /api/tasks           # 创建新任务
PUT    /api/tasks/:id       # 更新任务
DELETE /api/tasks/:id       # 删除任务
PATCH  /api/tasks/batch-update  # 批量更新任务
GET    /api/tasks/stats/summary  # 获取任务统计
```

### 用户接口 (/api/users)
```
GET    /api/users           # 获取用户列表
GET    /api/users/:id       # 获取指定用户
POST   /api/users           # 创建新用户
PUT    /api/users/:id       # 更新用户信息
DELETE /api/users/:id       # 删除用户
GET    /api/users/stats/summary  # 获取用户统计
```

### 项目接口 (/api/projects)
```
GET    /api/projects        # 获取项目列表
GET    /api/projects/:id    # 获取指定项目
POST   /api/projects        # 创建新项目
PUT    /api/projects/:id    # 更新项目
DELETE /api/projects/:id    # 删除项目
PATCH  /api/projects/:id/members  # 管理项目成员
GET    /api/projects/stats/summary  # 获取项目统计
```

## 数据模型

### 任务 (Task)
```json
{
  "id": "uuid",
  "title": "任务标题",
  "description": "任务描述",
  "status": "todo|in-progress|completed",
  "priority": "low|medium|high|urgent",
  "assignedTo": "用户ID",
  "projectId": "项目ID",
  "dueDate": "2024-12-31T23:59:59.999Z",
  "tags": ["标签1", "标签2"],
  "createdAt": "ISO日期",
  "updatedAt": "ISO日期",
  "completedAt": "ISO日期或null"
}
```

### 用户 (User)
```json
{
  "id": "uuid",
  "username": "用户名",
  "email": "邮箱",
  "name": "真实姓名",
  "role": "admin|manager|user",
  "department": "部门",
  "phone": "电话",
  "status": "active|inactive|suspended",
  "avatar": "头像URL",
  "createdAt": "ISO日期",
  "updatedAt": "ISO日期",
  "lastLoginAt": "ISO日期或null"
}
```

### 项目 (Project)
```json
{
  "id": "uuid",
  "name": "项目名称",
  "description": "项目描述",
  "status": "planning|active|on-hold|completed|cancelled",
  "priority": "low|medium|high|urgent",
  "managerId": "项目经理ID",
  "members": ["成员ID列表"],
  "startDate": "开始日期",
  "endDate": "结束日期",
  "budget": "预算",
  "tags": ["标签列表"],
  "progress": 0-100,
  "createdAt": "ISO日期",
  "updatedAt": "ISO日期",
  "completedAt": "ISO日期或null"
}
```

## 快速开始

### 本地开发
```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 或生产模式启动
npm start
```

### API 使用示例

#### 创建任务
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "完成API文档",
    "description": "编写完整的API接口文档",
    "priority": "high",
    "dueDate": "2024-01-31T23:59:59.999Z",
    "tags": ["文档", "API"]
  }'
```

#### 获取任务列表
```bash
# 获取所有任务
curl http://localhost:3000/api/tasks

# 按状态过滤
curl "http://localhost:3000/api/tasks?status=todo&priority=high"

# 分页查询
curl "http://localhost:3000/api/tasks?page=1&limit=5"
```

#### 创建用户
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "name": "John Doe",
    "role": "user",
    "department": "开发部"
  }'
```

#### 创建项目
```bash
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "移动应用开发",
    "description": "开发公司移动应用",
    "priority": "high",
    "startDate": "2024-01-01",
    "endDate": "2024-06-30",
    "budget": 100000
  }'
```

## 数据存储

数据以 JSON 文件形式存储在 `data/` 目录下：
- `tasks.json` - 任务数据
- `users.json` - 用户数据  
- `projects.json` - 项目数据

文件会在首次运行时自动创建，支持并发访问。

## 部署

### 环境变量
- `PORT` - 服务器端口（默认：3000）
- `NODE_ENV` - 运行环境（development/production）

### 生产部署
项目已配置好 Miaobu 部署，推送代码后会自动构建和部署。

## 技术栈

- **Node.js** - 运行时环境
- **Express** - Web 框架
- **UUID** - 生成唯一ID
- **CORS** - 跨域支持
- **文件系统** - JSON 文件存储

## 特性

✅ RESTful API 设计  
✅ 完整的 CRUD 操作  
✅ 数据验证和错误处理  
✅ 分页和过滤支持  
✅ 统计信息接口  
✅ 批量操作支持  
✅ 无数据库依赖  
✅ 生产就绪  

## 贡献

欢迎提交 Issue 和 Pull Request 来改善这个项目！

## 许可证

MIT License