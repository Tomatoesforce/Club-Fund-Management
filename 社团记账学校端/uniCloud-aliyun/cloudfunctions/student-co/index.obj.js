const db = uniCloud.database();
const dbCmd = db.command;

module.exports = {
	_before: function() {
		// student-co runs as server admin, bypasses JQL permissions
	},

	/**
	 * 学生登录
	 * @param {string} username
	 * @param {string} password
	 */
	async login(username, password) {
		if (!username || !password) {
			return { errCode: 1, errMsg: '用户名和密码不能为空' };
		}
		const { data } = await db.collection('club-students')
			.where({ username, password })
			.get();
		if (data.length === 0) {
			return { errCode: 1, errMsg: '用户名或密码错误' };
		}
		const student = data[0];
		student.id = student._id;
		return { errCode: 0, data: student };
	},

	/**
	 * 学生注册
	 * @param {string} username
	 * @param {string} password
	 * @param {string} displayName
	 */
	async register(username, password, displayName) {
		if (!username || !password) {
			return { errCode: 1, errMsg: '用户名和密码不能为空' };
		}
		if (username.length < 2) {
			return { errCode: 1, errMsg: '用户名至少2个字符' };
		}
		const { data: existing } = await db.collection('club-students')
			.where({ username })
			.get();
		if (existing.length > 0) {
			return { errCode: 1, errMsg: '用户名已存在' };
		}
		const res = await db.collection('club-students').add({
			username,
			password,
			displayName: displayName || username,
			createdAt: Date.now()
		});
		const newStudent = {
			_id: res.id,
			id: res.id,
			username,
			password,
			displayName: displayName || username,
			createdAt: Date.now()
		};
		// 创建欢迎消息
		await db.collection('club-messages').add({
			userId: res.id,
			title: '注册成功',
			content: '欢迎注册！请加入或创建一个社团开始使用。',
			isRead: false,
			createdAt: Date.now()
		});
		return { errCode: 0, data: newStudent };
	},

	/**
	 * 获取学生相关的全部数据（用于初始化本地缓存）
	 * 返回数据经过转换以兼容学生端现有代码（分→元，时间戳→日期字符串，_id→id）
	 * @param {string} studentId
	 */
	async getAllData(studentId) {
		const empty = { users: [], clubs: [], members: [], transactions: [], requests: [], logs: [], messages: [] };
		if (!studentId) return { errCode: 0, data: empty };

		const { data: myMemberships } = await db.collection('club-members')
			.where({ userId: studentId, status: dbCmd.neq(1) })
			.get();
		const clubIds = myMemberships.map(m => m.clubId);

		const { data: myRequests } = await db.collection('club-requests')
			.where({ userId: studentId })
			.get();
		for (const r of myRequests) {
			if (!clubIds.includes(r.clubId)) clubIds.push(r.clubId);
		}

		// 辅助函数：时间戳→日期字符串
		const fmtDate = (ts) => {
			if (!ts) return new Date().toISOString().slice(0, 10);
			const d = new Date(ts);
			return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
		};
		const fmtDateTime = (ts) => {
			if (!ts) return new Date().toLocaleString();
			const d = new Date(ts);
			return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
		};

		if (clubIds.length === 0) {
			const { data: allStudents } = await db.collection('club-students').get();
			const { data: messages } = await db.collection('club-messages')
				.where({ userId: studentId }).get();
			for (const s of allStudents) s.id = s._id;
			for (const m of messages) {
				m.id = m._id;
				m.timestamp = fmtDateTime(m.createdAt);
			}
			return {
				errCode: 0,
				data: { users: allStudents, clubs: [], members: [], transactions: [], requests: [], logs: [], messages }
			};
		}

		const [clubsRes, membersRes, txsRes, reqsRes, logsRes, msgsRes, studentsRes] = await Promise.all([
			db.collection('club-clubs').where({ _id: dbCmd.in(clubIds) }).get(),
			db.collection('club-members').where({ clubId: dbCmd.in(clubIds), status: dbCmd.neq(1) }).get(),
			db.collection('club-transactions').where({ clubId: dbCmd.in(clubIds) }).orderBy('date', 'desc').get(),
			db.collection('club-requests').where({ clubId: dbCmd.in(clubIds) }).get(),
			db.collection('club-logs').where({ clubId: dbCmd.in(clubIds) }).orderBy('createdAt', 'desc').get(),
			db.collection('club-messages').where({ userId: studentId }).get(),
			db.collection('club-students').get()
		]);

		// 转换数据以兼容学生端现有代码
		const data = {
			users: studentsRes.data.map(s => { s.id = s._id; return s; }),
			clubs: clubsRes.data.map(c => {
				c.id = c._id;
				c.budget = c.budget / 100; // 分→元
				return c;
			}),
			members: membersRes.data.map(m => { m.id = m._id; return m; }),
			transactions: txsRes.data.map(t => {
				t.id = t._id;
				t.amount = t.amount / 100; // 分→元
				t.date = fmtDate(t.date);
				return t;
			}),
			requests: reqsRes.data.map(r => { r.id = r._id; return r; }),
			logs: logsRes.data.map(l => {
				l.id = l._id;
				l.timestamp = fmtDateTime(l.createdAt);
				l.operatorName = l.operatorName || '';
				l.target = l.target || '';
				return l;
			}),
			messages: msgsRes.data.map(m => {
				m.id = m._id;
				m.timestamp = fmtDateTime(m.createdAt);
				return m;
			})
		};
		return { errCode: 0, data };
	},

	/**
	 * 根据邀请码查找社团
	 */
	async findClubByInviteCode(code) {
		if (!code) return { errCode: 1, errMsg: '请输入邀请码' };
		const { data } = await db.collection('club-clubs')
			.where({ inviteCode: code })
			.get();
		if (data.length === 0) return { errCode: 1, errMsg: '邀请码无效' };
		const club = data[0];
		club.id = club._id;
		club.budget = club.budget / 100; // 分→元
		return { errCode: 0, data: club };
	},

	/**
	 * 创建社团
	 */
	async createClub({ name, budget, inviteCode, createdBy }) {
		if (!name) return { errCode: 1, errMsg: '请输入社团名称' };
		const { data: existing } = await db.collection('club-clubs')
			.where({ name }).get();
		if (existing.length > 0) return { errCode: 1, errMsg: '社团名称已存在' };

		const inviteCode2 = inviteCode || Math.random().toString(36).substring(2, 8).toUpperCase();
		const budgetInt = Math.round(parseFloat(budget) || 0);
		const res = await db.collection('club-clubs').add({
			name,
			inviteCode: inviteCode2,
			budget: budgetInt, // 学生端传过来的是分，直接存
			createdBy,
			status: 0,
			createdAt: Date.now()
		});
		const club = {
			_id: res.id, id: res.id,
			name, inviteCode: inviteCode2,
			budget: budgetInt / 100, // 返回元
			createdBy, status: 0
		};
		return { errCode: 0, data: club };
	},

	/**
	 * 更新社团信息
	 */
	async updateClub(id, data) {
		const updateData = { updatedAt: Date.now() };
		if (data.name !== undefined) updateData.name = data.name;
		if (data.budget !== undefined) updateData.budget = Math.round(parseFloat(data.budget) * 100);
		if (data.inviteCode !== undefined) updateData.inviteCode = data.inviteCode;
		if (data.status !== undefined) updateData.status = data.status;

		await db.collection('club-clubs').doc(id).update(updateData);
		const { data: club } = await db.collection('club-clubs').doc(id).get();
		if (club.length) {
			club[0].id = club[0]._id;
			club[0].budget = club[0].budget / 100;
		}
		return { errCode: 0, data: club.length ? club[0] : null };
	},

	/**
	 * 添加社团成员
	 */
	async addMember(data) {
		if (!data.clubId || !data.userId) return { errCode: 1, errMsg: '参数不完整' };
		const { data: existing } = await db.collection('club-members')
			.where({ clubId: data.clubId, userId: data.userId, status: dbCmd.neq(1) })
			.get();
		if (existing.length > 0) return { errCode: 1, errMsg: '已在该社团中' };

		const res = await db.collection('club-members').add({
			clubId: data.clubId,
			userId: data.userId,
			role: data.role || '普通社员',
			nickname: data.nickname || '',
			status: 0,
			joinedAt: Date.now()
		});
		const member = {
			_id: res.id, id: res.id,
			clubId: data.clubId, userId: data.userId,
			role: data.role || '普通社员',
			nickname: data.nickname || '',
			status: 0, joinedAt: Date.now()
		};
		return { errCode: 0, data: member };
	},

	/**
	 * 移除成员/退出社团
	 */
	async removeMember(clubId, userId) {
		await db.collection('club-members')
			.where({ clubId, userId })
			.update({ status: 1 });
		return { errCode: 0 };
	},

	/**
	 * 更新成员信息（昵称等）
	 */
	async updateMember(clubId, userId, data) {
		await db.collection('club-members')
			.where({ clubId, userId })
			.update(data);
		return { errCode: 0 };
	},

	/**
	 * 创建交易（记账）
	 * 学生端传过来的金额单位为元，云存储单位为分
	 */
	async createTransaction(data) {
		const doc = {
			clubId: data.clubId,
			amount: Math.round(parseFloat(data.amount) * 100), // 元→分
			type: data.type || 'expense',
			category: data.category,
			description: data.description || data.category,
			date: data.date ? new Date(data.date).getTime() : Date.now(),
			operatorId: data.operatorId,
			operatorName: data.operatorName,
			status: data.status || 'pending',
			rejectReason: null,
			reviewedBy: null,
			reviewedAt: null,
			reversalOf: null,
			createdAt: Date.now()
		};
		const res = await db.collection('club-transactions').add(doc);
		doc._id = res.id;
		doc.id = res.id;
		doc.amount = parseFloat(data.amount); // 返回元
		doc.date = data.date;
		return { errCode: 0, data: doc };
	},

	/**
	 * 更新交易（审批/拒绝/编辑）
	 */
	async updateTransaction(id, data) {
		const updateData = {};
		if (data.status !== undefined) updateData.status = data.status;
		if (data.rejectReason !== undefined) updateData.rejectReason = data.rejectReason;
		if (data.reviewedBy !== undefined) updateData.reviewedBy = data.reviewedBy;
		if (data.reviewedAt !== undefined) updateData.reviewedAt = data.reviewedAt;
		if (data.amount !== undefined) updateData.amount = Math.round(parseFloat(data.amount) * 100);
		if (data.category !== undefined) updateData.category = data.category;
		if (data.description !== undefined) updateData.description = data.description;
		if (data.date !== undefined) updateData.date = new Date(data.date).getTime();
		if (data.reversalOf !== undefined) updateData.reversalOf = data.reversalOf;
		if (data.operatorId !== undefined) updateData.operatorId = data.operatorId;
		if (data.operatorName !== undefined) updateData.operatorName = data.operatorName;

		await db.collection('club-transactions').doc(id).update(updateData);
		const { data: doc } = await db.collection('club-transactions').doc(id).get();
		if (doc.length) {
			doc[0].id = doc[0]._id;
			doc[0].amount = doc[0].amount / 100;
			doc[0].date = doc[0].date ? new Date(doc[0].date).toISOString().slice(0, 10) : '';
		}
		return { errCode: 0, data: doc.length ? doc[0] : null };
	},

	/**
	 * 创建入社申请
	 */
	async createRequest(data) {
		const { data: existing } = await db.collection('club-requests')
			.where({ userId: data.userId, clubId: data.clubId, status: 'pending' })
			.get();
		if (existing.length > 0) return { errCode: 1, errMsg: '已提交申请，请等待社长审批' };

		const res = await db.collection('club-requests').add({
			clubId: data.clubId,
			userId: data.userId,
			userName: data.userName,
			reason: data.reason || '申请加入社团',
			status: 'pending',
			createdAt: Date.now()
		});
		const doc = {
			_id: res.id, id: res.id,
			clubId: data.clubId, userId: data.userId,
			userName: data.userName, reason: data.reason || '申请加入社团',
			status: 'pending'
		};
		return { errCode: 0, data: doc };
	},

	/**
	 * 更新入社申请
	 */
	async updateRequest(id, data) {
		await db.collection('club-requests').doc(id).update({
			...data,
			reviewedAt: Date.now()
		});
		const { data: doc } = await db.collection('club-requests').doc(id).get();
		if (doc.length) doc[0].id = doc[0]._id;
		return { errCode: 0, data: doc.length ? doc[0] : null };
	},

	/**
	 * 批量驳回申请（退出社团时）
	 */
	async rejectPendingRequests(userId, clubId) {
		await db.collection('club-requests')
			.where({ userId, clubId, status: 'pending' })
			.update({ status: 'rejected', reviewedAt: Date.now() });
		return { errCode: 0 };
	},

	/**
	 * 创建操作日志
	 */
	async createLog(data) {
		const res = await db.collection('club-logs').add({
			clubId: data.clubId,
			operatorName: data.operatorName,
			action: data.action,
			target: data.target || '',
			createdAt: Date.now()
		});
		const doc = {
			_id: res.id, id: res.id,
			clubId: data.clubId, operatorName: data.operatorName,
			action: data.action, target: data.target || '',
			timestamp: new Date().toLocaleString()
		};
		return { errCode: 0, data: doc };
	},

	/**
	 * 创建消息
	 */
	async createMessage(data) {
		const res = await db.collection('club-messages').add({
			userId: data.userId,
			clubId: data.clubId || '',
			title: data.title,
			content: data.content,
			isRead: data.isRead || false,
			createdAt: Date.now()
		});
		const doc = {
			_id: res.id, id: res.id,
			userId: data.userId, clubId: data.clubId || '',
			title: data.title, content: data.content,
			isRead: data.isRead || false,
			timestamp: new Date().toLocaleString()
		};
		return { errCode: 0, data: doc };
	},

	/**
	 * 标记消息已读
	 */
	async markMessageRead(id) {
		await db.collection('club-messages').doc(id).update({ isRead: true });
		return { errCode: 0 };
	},

	/**
	 * 更新学生资料
	 */
	async updateStudent(id, data) {
		const updateData = {};
		if (data.displayName !== undefined) updateData.displayName = data.displayName;
		if (data.password !== undefined) updateData.password = data.password;
		if (Object.keys(updateData).length === 0) return { errCode: 0 };
		await db.collection('club-students').doc(id).update(updateData);
		const { data: doc } = await db.collection('club-students').doc(id).get();
		if (doc.length) doc[0].id = doc[0]._id;
		return { errCode: 0, data: doc.length ? doc[0] : null };
	},

	/**
	 * 获取学校配置
	 */
	async getConfig(key) {
		const { data } = await db.collection('club-config')
			.where({ key })
			.get();
		return { errCode: 0, data: data.length ? data[0] : null };
	}
};
