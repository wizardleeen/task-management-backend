const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'users.json');

// 工具函数
const readUsers = async () => {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeUsers([]);
      return [];
    }
    throw error;
  }
};

const writeUsers = async (users) => {
  await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2));
};

// 获取所有用户
router.get('/', async (req, res) => {
  try {
    const users = await readUsers();
    const { role, status, page = 1, limit = 10 } = req.query;
    
    let filteredUsers = users;
    
    // 过滤条件
    if (role) {
      filteredUsers = filteredUsers.filter(user => user.role === role);
    }
    if (status) {
      filteredUsers = filteredUsers.filter(user => user.status === status);
    }
    
    // 分页
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);
    
    // 移除敏感信息
    const safeUsers = paginatedUsers.map(user => {
      const { password, ...safeUser } = user;
      return safeUser;
    });
    
    res.json({
      success: true,
      data: safeUsers,
      pagination: {
        total: filteredUsers.length,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(filteredUsers.length / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取用户失败', error: error.message });
  }
});

// 获取指定用户
router.get('/:id', async (req, res) => {
  try {
    const users = await readUsers();
    const user = users.find(u => u.id === req.params.id);
    
    if (!user) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    
    // 移除密码字段
    const { password, ...safeUser } = user;
    
    res.json({ success: true, data: safeUser });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取用户失败', error: error.message });
  }
});

// 创建新用户
router.post('/', async (req, res) => {
  try {
    const { username, email, name, role = 'user', department, phone } = req.body;
    
    if (!username || !email || !name) {
      return res.status(400).json({ 
        success: false, 
        message: '用户名、邮箱和姓名不能为空' 
      });
    }
    
    const users = await readUsers();
    
    // 检查用户名和邮箱是否已存在
    const existingUser = users.find(u => u.username === username || u.email === email);
    if (existingUser) {
      return res.status(409).json({ 
        success: false, 
        message: '用户名或邮箱已存在' 
      });
    }
    
    const newUser = {
      id: uuidv4(),
      username,
      email,
      name,
      role, // admin, manager, user
      department: department || '',
      phone: phone || '',
      status: 'active',
      avatar: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: null
    };
    
    users.push(newUser);
    await writeUsers(users);
    
    // 返回时移除敏感信息
    const { password, ...safeUser } = newUser;
    
    res.status(201).json({ 
      success: true, 
      data: safeUser, 
      message: '用户创建成功' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建用户失败', error: error.message });
  }
});

// 更新用户信息
router.put('/:id', async (req, res) => {
  try {
    const users = await readUsers();
    const userIndex = users.findIndex(u => u.id === req.params.id);
    
    if (userIndex === -1) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    
    const { username, email, name, role, department, phone, status, avatar } = req.body;
    const currentUser = users[userIndex];
    
    // 如果更新用户名或邮箱，检查是否与其他用户冲突
    if ((username && username !== currentUser.username) || 
        (email && email !== currentUser.email)) {
      const conflictUser = users.find((u, index) => 
        index !== userIndex && (u.username === username || u.email === email)
      );
      if (conflictUser) {
        return res.status(409).json({ 
          success: false, 
          message: '用户名或邮箱已被其他用户使用' 
        });
      }
    }
    
    // 更新用户字段
    const updatedUser = {
      ...currentUser,
      username: username !== undefined ? username : currentUser.username,
      email: email !== undefined ? email : currentUser.email,
      name: name !== undefined ? name : currentUser.name,
      role: role !== undefined ? role : currentUser.role,
      department: department !== undefined ? department : currentUser.department,
      phone: phone !== undefined ? phone : currentUser.phone,
      status: status !== undefined ? status : currentUser.status,
      avatar: avatar !== undefined ? avatar : currentUser.avatar,
      updatedAt: new Date().toISOString()
    };
    
    users[userIndex] = updatedUser;
    await writeUsers(users);
    
    // 移除密码字段
    const { password, ...safeUser } = updatedUser;
    
    res.json({ 
      success: true, 
      data: safeUser, 
      message: '用户信息更新成功' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新用户信息失败', error: error.message });
  }
});

// 删除用户
router.delete('/:id', async (req, res) => {
  try {
    const users = await readUsers();
    const userIndex = users.findIndex(u => u.id === req.params.id);
    
    if (userIndex === -1) {
      return res.status(404).json({ success: false, message: '用户不存在' });
    }
    
    const deletedUser = users.splice(userIndex, 1)[0];
    await writeUsers(users);
    
    // 移除密码字段
    const { password, ...safeUser } = deletedUser;
    
    res.json({ 
      success: true, 
      data: safeUser, 
      message: '用户删除成功' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除用户失败', error: error.message });
  }
});

// 获取用户统计信息
router.get('/stats/summary', async (req, res) => {
  try {
    const users = await readUsers();
    
    const stats = {
      total: users.length,
      byRole: {
        admin: users.filter(u => u.role === 'admin').length,
        manager: users.filter(u => u.role === 'manager').length,
        user: users.filter(u => u.role === 'user').length
      },
      byStatus: {
        active: users.filter(u => u.status === 'active').length,
        inactive: users.filter(u => u.status === 'inactive').length,
        suspended: users.filter(u => u.status === 'suspended').length
      },
      byDepartment: users.reduce((acc, user) => {
        const dept = user.department || '未分配';
        acc[dept] = (acc[dept] || 0) + 1;
        return acc;
      }, {})
    };
    
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计信息失败', error: error.message });
  }
});

module.exports = router;