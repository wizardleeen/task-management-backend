const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'tasks.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 确保数据目录存在
const ensureDataDir = async () => {
  try {
    await fs.mkdir(path.join(__dirname, 'data'), { recursive: true });
  } catch (error) {
    console.error('创建数据目录失败:', error);
  }
};

// 读取数据文件
const readDataFile = async (filePath, defaultData = []) => {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeDataFile(filePath, defaultData);
      return defaultData;
    }
    throw error;
  }
};

// 写入数据文件
const writeDataFile = async (filePath, data) => {
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('写入数据文件失败:', error);
    throw error;
  }
};

// 路由处理器
const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/users');
const projectRoutes = require('./routes/projects');

// API 路由
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);

// 根路径
app.get('/', (req, res) => {
  res.json({
    message: '任务管理后端系统 API',
    version: '1.0.0',
    endpoints: {
      tasks: '/api/tasks',
      users: '/api/users',
      projects: '/api/projects'
    },
    documentation: {
      tasks: {
        'GET /api/tasks': '获取所有任务',
        'GET /api/tasks/:id': '获取指定任务',
        'POST /api/tasks': '创建新任务',
        'PUT /api/tasks/:id': '更新任务',
        'DELETE /api/tasks/:id': '删除任务'
      },
      users: {
        'GET /api/users': '获取所有用户',
        'GET /api/users/:id': '获取指定用户',
        'POST /api/users': '创建新用户',
        'PUT /api/users/:id': '更新用户信息',
        'DELETE /api/users/:id': '删除用户'
      },
      projects: {
        'GET /api/projects': '获取所有项目',
        'GET /api/projects/:id': '获取指定项目',
        'POST /api/projects': '创建新项目',
        'PUT /api/projects/:id': '更新项目',
        'DELETE /api/projects/:id': '删除项目'
      }
    }
  });
});

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('服务器错误:', error);
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在'
  });
});

// 启动服务器
const startServer = async () => {
  try {
    await ensureDataDir();
    
    app.listen(PORT, () => {
      console.log(`✅ 任务管理后端系统启动成功!`);
      console.log(`🚀 服务器运行在端口: ${PORT}`);
      console.log(`📖 API 文档: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;