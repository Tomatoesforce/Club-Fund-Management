<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData"
					:type="exportExcel.type" :name="exportExcel.filename">
					<button class="uni-button" type="primary" size="mini">导出Excel</button>
				</download-excel>
			</view>
		</view>
		<view style="padding: 12px 15px; background: #fff; border-bottom: 1px solid #ebeef5; font-size: 16px; font-weight: 600; color: #333;">操作日志</view>
		<view class="uni-container">
			<unicloud-db ref="udb" collection="club-logs" :where="where" page-data="replace"
				:orderby="orderby" :getcount="true" :page-size="options.pageSize"
				:page-current="options.pageCurrent" v-slot:default="{ data, pagination, loading, error, options: dbOptions }"
				loadtime="manual" @load="onqueryload">
				<uni-table ref="table" :loading="loading" border stripe>
					<uni-tr>
						<uni-th align="center">社团ID</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.action_localdata"
							@filter-change="filterChange($event, 'action')">操作类型</uni-th>
						<uni-th align="center">操作人</uni-th>
						<uni-th align="center">操作对象</uni-th>
						<uni-th align="center" sortable @sort-change="sortChange($event, 'createdAt')">操作时间</uni-th>
					</uni-tr>
					<uni-tr v-for="(item,index) in data" :key="index">
						<uni-td align="center">{{item.clubId}}</uni-td>
						<uni-td align="center">{{item.action}}</uni-td>
						<uni-td align="center">{{item.operatorName}}</uni-td>
						<uni-td align="center">{{item.target || '-'}}</uni-td>
						<uni-td align="center"><uni-dateformat :date="item.createdAt"></uni-dateformat></uni-td>
					</uni-tr>
				</uni-table>
				<view class="uni-pagination-box">
					<uni-pagination show-icon show-page-size :page-size="pagination.size" v-model="pagination.current"
						:total="pagination.count" @change="onPageChanged" @pageSizeChange="changeSize" />
				</view>
			</unicloud-db>
		</view>
	</view>
</template>

<script>
const db = uniCloud.database()
const dbOrderBy = 'createdAt desc'
const pageSize = 20
const pageCurrent = 1
const orderByMapping = { "ascending": "asc", "descending": "desc" }

export default {
	data() {
		return {
			where: '',
			orderby: dbOrderBy,
			selectedIndexs: [],
			options: {
				pageSize, pageCurrent,
				filterData: {
					action_localdata: [
						{ text: "创建社团", value: "创建社团" },
						{ text: "添加记账", value: "添加记账" },
						{ text: "批准经费", value: "批准经费" },
						{ text: "拒绝经费", value: "拒绝经费" },
						{ text: "冲销记账", value: "冲销记账" },
						{ text: "提交经费申请", value: "提交经费申请" },
						{ text: "退出社团", value: "退出社团" },
						{ text: "移除成员", value: "移除成员" },
						{ text: "批准入社", value: "批准入社" }
					]
				}
			},
			exportExcel: {
				filename: "club-logs.xls", type: "xls",
				fields: { "操作类型": "action", "操作人": "operatorName", "操作对象": "target", "时间": "createdAt" }
			},
			exportExcelData: []
		}
	},
	onReady() {
		this._filter = {}
		this.$refs.udb.loadData()
	},
	methods: {
		onqueryload(data) {
			for (const item of data) { item.createdAt = this.$formatDate(item.createdAt) }
			this.exportExcelData = data
		},
		loadData(clear = true) { this.$refs.udb.loadData({ clear }) },
		onPageChanged(e) {
			this.selectedIndexs.length = 0
			this.$refs.table.clearSelection()
			this.$refs.udb.loadData({ current: e.current })
		},
		changeSize(pageSize) {
			this.options.pageSize = pageSize
			this.options.pageCurrent = 1
			this.$nextTick(() => this.loadData())
		},
		sortChange(e, name) {
			if (e.order) { this.orderby = name + ' ' + orderByMapping[e.order] }
			else { this.orderby = '' }
			this.$refs.table.clearSelection()
			this.$nextTick(() => this.$refs.udb.loadData())
		},
		filterChange(e, name) {
			this._filter[name] = { type: e.filterType, value: e.filter }
			const conditions = []
			for (const key in this._filter) {
				if (this._filter[key].value && this._filter[key].value.length) {
					conditions.push({ [key]: this._filter[key].value[0] })
				}
			}
			this.where = conditions.length ? db.command.and(conditions) : ''
			this.$nextTick(() => this.$refs.udb.loadData())
		}
	}
}
</script>
